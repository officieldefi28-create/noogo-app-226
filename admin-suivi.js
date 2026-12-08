/* Noogó — onglet « Suivi » de l'admin : ventes, stock, production, dépenses, bilan.
   Tout est calculé par le serveur (/api/suivi) ; cette page n'affiche et n'envoie que des faits. */
(function () {
"use strict";
var A = window.NOOGO_ADMIN;
if (!A) return;
var $ = function (id) { return document.getElementById(id); };
var esc = A.esc;
var fcfa = function (n) { n = Math.round(Number(n) || 0); return n.toLocaleString("fr-FR").replace(/[  ]/g, " ") + " F"; };
var signe = function (n) { return (n > 0 ? "+" : "") + fcfa(n); };
var jourJ = function (dx) { var d = new Date(Date.now() + (dx || 0) * 86400000); return d.toISOString().slice(0, 10); };
var dateFr = function (d) { var p = String(d || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] : d; };

var E = { vue: null, sous: "resume", periode: "mois", du: "", au: "", ouvert: null, soir: null, soirDate: jourJ(0), message: "", nbLignesLot: 1, ouv: {}, saisie: null, plus: null, fiche: null, edit: null, autres: false };
var timer = null;

/* ---------- styles propres à l'onglet ---------- */
var css = document.createElement("style");
css.textContent = [
  "#p-suivi .sous{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}",
  "#p-suivi .sous::-webkit-scrollbar{display:none}",
  "#p-suivi .sous button{flex:0 0 auto;border:1.5px solid var(--bord);background:#fff;border-radius:999px;padding:9px 16px;font-weight:600;font-size:14px;cursor:pointer;color:var(--brun-3);min-height:44px}",
  "#p-suivi .sous button[aria-pressed=true]{background:var(--brun);color:var(--or-clair);border-color:var(--brun)}",
  "#p-suivi .kpis{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}",
  "#p-suivi .kpi{background:#fff;border:1px solid var(--bord);border-radius:14px;padding:12px 14px}",
  "#p-suivi .kpi small{display:block;color:var(--gris);font-size:12.5px;font-weight:600}",
  "#p-suivi .kpi b{display:block;font-size:20px;font-family:var(--police-titre);margin-top:2px}",
  "#p-suivi .kpi:not(.gros):nth-of-type(4n+2){background:#eef6ea}#p-suivi .kpi:not(.gros):nth-of-type(4n+3){background:#fdf0d5}#p-suivi .kpi:not(.gros):nth-of-type(4n+0){background:#e8eff9}#p-suivi .kpi:not(.gros):nth-of-type(4n+1){background:#fde6d6}",
  "#p-suivi .kpi.gros{grid-column:1/-1;background:var(--brun);color:#fff;border-color:var(--brun)}",
  "#p-suivi .kpi.gros small{color:var(--or-clair)}#p-suivi .kpi.gros b{font-size:28px;color:#fff}",
  "#p-suivi .pos{color:#1b7a34}#p-suivi .neg{color:#c62828}",
  "#p-suivi table{width:100%;border-collapse:collapse;font-size:14px}",
  "#p-suivi th{text-align:left;font-size:12px;color:var(--gris);font-weight:700;padding:6px 6px;border-bottom:1px solid var(--bord)}",
  "#p-suivi td{padding:8px 6px;border-bottom:1px solid #f0e6c8;vertical-align:middle}",
  "#p-suivi td.n,#p-suivi th.n{text-align:right;white-space:nowrap}",
  "#p-suivi .bar{height:10px;border-radius:6px;background:linear-gradient(90deg,#1f5a2e,#c9982b);min-width:2px}",
  "#p-suivi .ligne-j{display:grid;grid-template-columns:48px 1fr 84px;gap:8px;align-items:center;font-size:13px;margin:6px 0}",
  "#p-suivi .rang{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #f0e6c8;font-size:14px}",
  "#p-suivi .rang .g{min-width:0}#p-suivi .rang .g small{display:block;color:var(--gris);font-size:12.5px}",
  "#p-suivi .grille2{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
  "#p-suivi .soir input.reste{width:84px;text-align:center;font-weight:700;font-size:18px;min-height:46px}",
  "#p-suivi .formulaire{border:2px solid var(--or);border-radius:14px;padding:14px;background:#fffdf4;margin:10px 0}",
  "#p-suivi h3{margin:0 0 8px}",
  "#p-suivi .astuce{font-size:13px;color:var(--gris);margin:0 0 10px}",
  "#p-suivi .sous.principal{gap:4px;overflow:visible;position:sticky;top:52px;z-index:20;background:var(--creme,#fbf6e9);padding:8px 0}",
  "#p-suivi .sous.principal button{flex:1 1 0;padding:9px 4px;border-radius:12px;font-size:14px;text-align:center}",
  "#p-suivi .ligne-edit{display:flex;gap:8px;align-items:center;margin:6px 0}#p-suivi .ligne-edit span{flex:1}#p-suivi .ligne-edit input{width:90px;text-align:right}",
  "#p-suivi .pastille{display:inline-block;background:#c62828;color:#fff;border-radius:999px;font-size:11px;min-width:18px;padding:1px 5px;margin-left:2px}",
  "#p-suivi details.rep{background:#fff;border:1px solid var(--bord);border-radius:16px;margin:10px 0;padding:0 14px;box-shadow:0 2px 8px rgba(60,40,10,.05)}",
  "#p-suivi details.rep .ri{font-size:22px;width:38px;height:38px;display:flex;align-items:center;justify-content:center;background:#f5ecd6;border-radius:10px;margin-right:12px;flex:none}",
  "#p-suivi details.rep .rt{flex:1;text-align:left}",
  "#p-suivi details.rep summary{cursor:pointer;font-weight:700;font-size:16px;color:var(--brun-3);padding:10px 0;list-style:none;display:flex;justify-content:space-between;align-items:center;min-height:58px}",
  "#p-suivi details.rep summary::-webkit-details-marker{display:none}",
  "#p-suivi details.rep summary::after{content:'›';color:#a06a1e;font-size:28px;margin-left:8px;transition:transform .15s}",
  "#p-suivi details.rep[open] summary::after{transform:rotate(90deg)}",
  "#p-suivi details.rep .corps{padding:0 0 12px}",
  "#p-suivi .tuiles-ajout{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
  "#p-suivi .tuiles-ajout button{background:#fff;border:1.5px solid var(--bord);border-radius:16px;padding:16px 12px;text-align:left;cursor:pointer;min-height:112px;display:flex;flex-direction:column;gap:2px}",
  "#p-suivi .tuiles-ajout button:active{background:#f6efe0}",
  "#p-suivi .tuiles-ajout i{font-style:normal;font-size:26px}#p-suivi .tuiles-ajout b{font-size:16px;color:var(--brun)}#p-suivi .tuiles-ajout small{color:var(--gris);font-size:12.5px;line-height:1.25}",
  "#p-suivi .membre{border:1.5px solid var(--bord);border-radius:14px;padding:12px;margin:10px 0;background:#fffdf4}#p-suivi .membre.inactif{opacity:.6}",
  "#p-suivi .menu-plus{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;background:#fff;border:1.5px solid var(--bord);border-radius:14px;padding:14px 16px;margin:8px 0 0;cursor:pointer;min-height:60px}",
  "#p-suivi .menu-plus b{display:block;font-size:16px;color:var(--brun)}#p-suivi .menu-plus small{display:block;color:var(--gris);font-size:13px;margin-top:2px}",
  "#p-suivi .retour-plus{display:inline-flex;align-items:center;border:0;background:none;color:var(--brun-3);font-weight:700;font-size:15px;padding:6px 0 10px;cursor:pointer;min-height:44px}"
].join("");
document.head.appendChild(css);

/* ---------- appels ---------- */
function appel(action, extra) {
  var corps = Object.assign({ action: action, jeton: A.jeton(), jourCloture: E.jourCloture || "" }, periodeCourante(), extra || {});
  return fetch("/api/suivi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) })
    .catch(function () { throw new Error("Pas de connexion internet."); })
    .then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401) { A.deconnecter(d.erreur || "Session expirée, reconnectez-vous."); var e = new Error("session"); e.silencieux = true; throw e; }
        if (!r.ok) throw new Error(d.erreur === "Action non reconnue" ? "Le serveur du site n'est pas à jour (mise à jour pas encore en ligne sur Vercel). Attendez 2 minutes puis rechargez la page." : (d.erreur || ("Erreur " + r.status)));
        return d;
      });
    });
}
function periodeCourante() {
  var p = E.periode, t = jourJ(0), debutMois = t.slice(0, 8) + "01";
  if (p === "jour") return { du: t, au: t };
  if (p === "semaine") return { du: jourJ(-6), au: t };
  if (p === "mois") return { du: debutMois, au: t };
  if (p === "mois-dernier") {
    var d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 1);
    var fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    return { du: d.toISOString().slice(0, 10), au: fin.toISOString().slice(0, 10) };
  }
  if (p === "hier") { var h1 = jourJ(-1); return { du: h1, au: h1 }; }
  if (p === "perso") return { du: E.du, au: E.au };
  return { du: "", au: "" };
}
function charge(action, extra, ok) {
  return appel(action, extra).then(function (d) { E.vue = d; if (ok) ok(d); rendre(); return d; })
    .catch(function (e) { if (!e.silencieux) A.toast(e.message, "err"); throw e; });
}
function rafraichir() { return charge("lire").catch(function () {}); }

/* ---------- ouverture ---------- */
function ouvrir() {
  var c = $("p-suivi");
  if (!c.dataset.pret) {
    c.dataset.pret = "1"; c.addEventListener("click", clic); c.addEventListener("change", change);
    c.addEventListener("toggle", function (ev) { var d = ev.target; if (d && d.classList && d.classList.contains("rep")) E.ouv[d.getAttribute("data-t")] = d.open; }, true);
  }
  if (!E.vue) c.innerHTML = '<p class="gris">Chargement du suivi…</p>';
  rafraichir();
  clearInterval(timer);
  timer = setInterval(function () { if (document.hidden || !$("p-suivi").classList.contains("actif") || E.ouvert || E.depart) return; rafraichir(); }, 60000);
}

/* ---------- rendu ---------- */
/* Cinq entrées seulement : tout le reste est rangé dans « Ajouter » et « Plus » */
var SOUS = [["resume", "Résumé"], ["argent", "💰 Argent"], ["ajout", "Ajouter"], ["equipe", "Équipe"], ["stock", "Stock"], ["plus", "Plus"]];
var PERIODES = [["jour", "Aujourd'hui"], ["hier", "Hier"], ["semaine", "7 jours"], ["mois", "Ce mois"]];
var PERIODES_PLUS = [["mois-dernier", "Mois dernier"], ["tout", "Tout"], ["perso", "Dates…"]];

function rendre() {
  var c = $("p-suivi"), v = E.vue;
  if (!v) return;
  if (E.sous === "equipe") lireEq();
  var nav = '<div class="sous principal" role="tablist">' + SOUS.map(function (s) { return '<button type="button" data-s="sous" data-v="' + s[0] + '" aria-pressed="' + (E.sous === s[0]) + '">' + s[1] + (s[0] === "equipe" && nbDemandes(v) ? ' <span class="pastille">' + nbDemandes(v) + '</span>' : "") + '</button>'; }).join("") + '</div>';
  var corps = { resume: vResume, argent: vArgent, ajout: vAjout, equipe: vEquipe, stock: vStockOnglet, plus: vPlus }[E.sous](v);
  var sel = document.activeElement && document.activeElement.id;
  c.innerHTML = nav + (E.message ? '<div class="msg msg-ok">' + esc(E.message) + '</div>' : "") + corps;
  if (sel && $(sel)) { try { $(sel).focus(); } catch (e) {} }
}
var DEPUIS_CONFIRM = "2026-10-24";
function recuAConfirmer(r) { return !r.du && r.paiement && r.paiement !== "Espèces" && r.verifie !== true && (r.verifie === false || String(r.date || "").slice(0, 10) >= DEPUIS_CONFIRM); }
function nbPaiements(v) { return (v.livraisons || []).filter(function (l) { return l.aConfirmer; }).length + (v.recus || []).filter(recuAConfirmer).length; }
function nbDemandes(v) { return (v.demandes || []).filter(function (d) { return d.statut === "attente"; }).length + nbPaiements(v) + nbAValider(v); }
/* Bloc repliable : l'état ouvert/fermé est retenu même quand la page se met à jour */
function repliable(titre, corps, ouvert) {
  var o = E.ouv[titre] != null ? E.ouv[titre] : !!ouvert;
  var IC = { "Bilan du jour": "📅", "Détail de la caisse": "💰", "Ventes par jour": "📈", "Par produit": "🍨", "Par point de vente": "📍", "Par vendeur (caisse)": "👤", "Dépenses par catégorie": "🧾", "Autres chiffres": "📊", "D'où viennent mes commandes": "🔎", "Changer l'objectif": "🎯" };
  var ic = IC[titre] || (/^Argent à récupérer/.test(titre) ? "💳" : "");
  return '<details class="rep" data-t="' + esc(titre) + '"' + (o ? " open" : "") + '><summary>' + (ic ? '<span class="ri">' + ic + '</span>' : "") + '<span class="rt">' + titre + '</span></summary><div class="corps">' + corps + '</div></details>';
}
function selPeriode() {
  var extra = PERIODES_PLUS.some(function (p) { return p[0] === E.periode; });
  var bouton = function (p) { return '<button type="button" data-s="periode" data-v="' + p[0] + '" aria-pressed="' + (E.periode === p[0]) + '">' + p[1] + '</button>'; };
  return '<div class="sous">' + PERIODES.map(bouton).join("") + '<button type="button" data-s="autres" aria-pressed="' + (extra || !!E.autres) + '">Autres ▾</button></div>' +
    (extra || E.autres ? '<div class="sous">' + PERIODES_PLUS.map(bouton).join("") + '</div>' : "") +
    (E.periode === "perso" ? '<div class="grille2" style="margin-bottom:10px"><div><label for="su-du">Du</label><input type="date" id="su-du" value="' + esc(E.du) + '"></div><div><label for="su-au">Au</label><input type="date" id="su-au" value="' + esc(E.au) + '"></div></div>' : "");
}
function optionsProduits(v, vide) {
  return (vide ? '<option value="">' + vide + '</option>' : "") + v.produits.filter(function (p) { return p.actif || p.interne; }).map(function (p) { return '<option value="' + esc(p.id) + '" data-prix="' + p.prix + '">' + esc(p.nom) + '</option>'; }).join("");
}
function optionsPoints(v, vide) {
  return '<option value="">' + vide + '</option>' + v.config.pointsVente.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join("");
}
function retour(texte, action, valeur) { return '<button class="retour-plus" type="button" data-s="' + action + '"' + (valeur != null ? ' data-v="' + valeur + '"' : "") + '>← ' + texte + '</button>'; }

/* Produits qui restent longtemps au congélateur : on suppose que les plus anciens sont vendus en premier */
var pubCfg = null;
function cfg() {
  var a = (A && A.reglages ? A.reglages() : null) || {};
  if (pubCfg === null) { pubCfg = {}; fetch("/api/reglages").then(function (r) { return r.json(); }).then(function (j) { pubCfg = j.reglages || {}; rendre(); }).catch(function () {}); }
  return Object.assign({}, pubCfg, a);
}
var com = {};
function chargerCom(cle, action, extra) {
  if (com[cle] !== undefined) return com[cle];
  com[cle] = null;
  fetch("/api/communaute", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ action: action, jeton: A.jeton() }, extra || {})) })
    .then(function (r) { return r.json(); }).then(function (d) { com[cle] = d || {}; rendre(); }).catch(function () { com[cle] = { erreur: "Pas de connexion" }; rendre(); });
  return null;
}
function rechargerCom(cle) { delete com[cle]; }
function appelCom(action, extra) {
  return fetch("/api/communaute", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ action: action, jeton: A.jeton() }, extra || {})) })
    .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.erreur || "Erreur"); return d; }); });
}
function dlcJours() { var n = parseInt(cfg().dlcJours, 10); return n > 0 ? n : 60; }
function vieuxStock(v) {
  var out = [], lots = (v.lots || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  (v.stock || []).forEach(function (x) {
    var reste = Math.max(0, x.theorique || 0); if (!reste) return;
    var plusVieux = null;
    lots.forEach(function (l) { (l.lignes || []).forEach(function (g) { if (g.produitId !== x.id || reste <= 0) return; var q = Math.min(reste, Number(g.qte) || 0); if (q > 0) { reste -= q; plusVieux = { date: l.date, qte: q }; } }); });
    if (!plusVieux) return;
    var age = Math.floor((Date.parse(jourJ(0)) - Date.parse(plusVieux.date)) / 86400000);
    if (age >= dlcJours()) out.push({ nom: x.nom, age: age, qte: plusVieux.qte });
  });
  return out;
}

/* ----- Résumé : l'essentiel d'abord, le détail se déplie ----- */
function vResume(v) {
  var b = v.bilan;
  var kpi = function (t, val, cls, extra) { return '<div class="kpi"><small>' + t + '</small><b class="' + (cls || "") + '">' + val + '</b>' + (extra ? '<small>' + extra + '</small>' : "") + '</div>'; };
  var pr = v.precedent;
  var delta = function (now, avant) {
    if (!pr) return "";
    if (!avant) return now > 0 ? '<span class="delta">Nouveau (rien avant)</span>' : "";
    var p = Math.round((now - avant) / Math.abs(avant) * 100);
    return '<span class="delta ' + (p >= 0 ? "pos" : "neg") + '">' + (p >= 0 ? "▲ +" : "▼ ") + p + " % vs période d'avant</span>";
  };
  var h = selPeriode();
  var chV = (b.charges || 0) + (b.chargesFixes || 0);
  h += '<div class="kpis"><div class="kpi gros"><small>Ventes · ' + esc(nomPeriode()) + '</small><b>' + fcfa(b.ca) + '</b><small>' + b.quantite + ' pièces vendues</small>' + (pr ? delta(b.ca, pr.ca) : "") + '</div>' +
    kpi(b.resultat >= 0 ? "Résultat : GAGNÉ" : "Résultat : PERDU", signe(b.resultat), b.resultat >= 0 ? "pos" : "neg", "ventes − coût des glaces − charges") +
    kpi("Stock en glaces", fcfa(b.valeurStock), "pos", "pas perdu : glaces au congélateur") +
    kpi("À rendre (emprunts)", fcfa(b.dette || 0), (b.dette || 0) > 0 ? "neg" : "", (b.dette || 0) > 0 ? "argent à rembourser" : "rien à rendre") +
    kpi("Caisse actuelle", fcfa(b.caisse), "", b.ecart > 0 ? "manque à expliquer (voir Argent)" : "argent attendu en caisse") +
    kpi("Charges (pub, loyer…)", fcfa(chV), "", b.production ? "Production " + fcfa(b.production) + " → va en stock" : "frais, publicité, salaires…") +
    kpi("Gain sur les glaces", fcfa(b.margeBrute), b.margeBrute >= 0 ? "pos" : "neg", b.margePct + " % des ventes") + '</div>';

  var pl = v.pipeline;
  if (pl && (pl.aRecuperer > 0 || ((pl.etapes["a-livrer"] || {}).n))) h += '<button class="menu-plus" type="button" data-s="vers" data-v="commandes"><span><b>📦 Commandes du site : ' + ((pl.etapes["a-livrer"] || {}).n || 0) + ' à livrer</b><small>' + fcfa(pl.aRecuperer) + ' encore à récupérer</small></span><span>›</span></button>';
  h += repliable("Bilan du jour", blocBilanJour(v));
  /* À surveiller : deux alertes visibles, le reste se déplie */
  var al = [];
  if (nbAValider(v)) al.push('<div class="alerte rouge"><b>' + nbAValider(v) + ' chose' + (nbAValider(v) > 1 ? 's' : '') + ' à valider :</b> ventes, production ou comptage envoyés par l\'équipe. Allez dans Équipe.</div>');
  (v.comptesEsp || []).filter(function (x) { return x.date >= jourJ(-2) && x.ecart < 0 && x.statut !== "accepte"; }).forEach(function (x) { al.push('<div class="alerte rouge"><b>Manque dans la caisse de ' + esc(x.vendeur) + ' :</b> ' + fcfa(-x.ecart) + ' le ' + esc(dateFr(x.date)) + '. Prévenez-la avant de valider.</div>'); });
  if (nbPaiements(v)) al.push('<div class="alerte rouge"><b>' + nbPaiements(v) + ' paiement' + (nbPaiements(v) > 1 ? 's' : '') + ' à confirmer :</b> vérifiez votre téléphone (65 12 09 02) puis allez dans Équipe › la personne.</div>');
  var dsv = ""; try { dsv = localStorage.getItem("noogo_sauv") || ""; } catch (e) {}
  var ageSv = dsv ? Math.floor((Date.parse(jourJ(0)) - Date.parse(dsv)) / 86400000) : 999;
  if (E.sauv) al.unshift(carteSauv());
  var cArg = cartesArgent(b);
  var pubP = pubDuPeriode(v), seuilP = (v.config && v.config.pubMaxPct) || 0;
  if (seuilP && b.ca > 0 && pubP / b.ca * 100 > seuilP) al.push('<div class="alerte rouge"><b>📣 La publicité coûte trop cher : ' + Math.round(pubP / b.ca * 100) + ' % des ventes</b><br><small>Vous aviez fixé ' + seuilP + ' %. Pub : ' + fcfa(pubP) + ' pour ' + fcfa(b.ca) + ' de ventes.</small></div>');
  if (b.dette > 0) al.unshift('<div class="alerte rouge"><b>💳 Emprunts à rendre : ' + fcfa(b.dette) + '</b><br><small>Argent emprunté, pas encore rendu. Tout se note dans l\'onglet Argent.</small><br><button class="btn btn-clair btn-petit" type="button" data-s="sous" data-v="argent" style="margin-top:6px">Ouvrir Argent</button></div>');
  if (cArg) al.unshift(cArg);
  if (ageSv >= 7) al.push('<div class="alerte rouge"><b>Pensez à sauvegarder :</b> ' + (dsv ? 'dernière sauvegarde il y a ' + ageSv + ' jours.' : 'aucune sauvegarde faite sur ce téléphone.') + ' <button class="btn btn-vert btn-petit" type="button" data-s="sauvegarder">Sauvegarder maintenant</button></div>');
  vieuxStock(v).forEach(function (x) { al.push('<div class="alerte rouge"><b>Produit gardé longtemps :</b> ' + esc(x.nom) + ' (' + x.qte + ' pots produits il y a ' + x.age + ' jours). Vérifiez la qualité et vendez-les en premier.</div>'); });
  var nomsOk = function (l) { return l.map(function (x) { return esc(x.nom) + " (" + x.theorique + ")"; }).join(", "); };
  if (b.alertes.length) al.push('<div class="alerte rouge"><b>Stock négatif :</b> ' + nomsOk(b.alertes) + '. Il manque une production ou un comptage.</div>');
  var bas = (v.stock || []).filter(function (x) { return x.actif && x.produit > 0 && x.theorique >= 0 && x.theorique <= 5; });
  if (bas.length) al.push('<div class="alerte"><b>Stock bas :</b> ' + nomsOk(bas) + ' — pensez à produire.</div>');
  var dernier = (v.comptages || []).length ? v.comptages[0].date : "";
  if ((v.ventes || []).length && dernier < jourJ(-1)) al.push('<div class="alerte"><b>Comptage du soir manquant :</b> dernier comptage ' + (dernier ? dateFr(dernier) : "jamais") + '. Sans lui, les ventes ne sont pas fiables.</div>');
  if (b.margeBrute < 0) al.push('<div class="alerte rouge"><b>Marge négative :</b> vous vendez moins cher que le coût de revient. Vérifiez les coûts dans Plus › Réglages.</div>');
  (v.controles || []).forEach(function (c) { if (c.titre === "Stock négatif") return; al.push('<div class="alerte' + (c.niveau === "rouge" ? " rouge" : "") + '"><b>' + esc(c.titre) + ' :</b> ' + esc(c.texte) + (c.vers ? '<br><button class="btn btn-or btn-petit" type="button" data-s="vers" data-v="' + esc(c.vers) + '" style="margin-top:6px">Voir et corriger</button>' : "") + '</div>'); });
  if (!al.length && b.ca > 0) al.push('<div class="alerte vert">Tout est en ordre : pas de stock négatif, comptage à jour.</div>');
  h += al.slice(0, 2).join("");
  if (al.length > 2) h += repliable((al.length - 2) + " autre" + (al.length > 3 ? "s" : "") + " alerte" + (al.length > 3 ? "s" : ""), al.slice(2).join(""));

  h += '<div class="grille2" style="margin:10px 0"><button class="btn btn-vert" type="button" data-s="rapport-wa">Rapport WhatsApp</button><button class="btn btn-clair" type="button" data-s="vers" data-v="envoi">Envoyer / exporter</button></div>';

  /* Détail de la caisse : d'où vient chaque franc */
  var cd = b.caisseDetail || {};
  var lc = function (t, val, cls) { return '<div class="rang"><span>' + t + '</span><b class="' + (cls || "") + '">' + val + '</b></div>'; };
  var det = '<p class="astuce">Voici d\'où vient le chiffre « Caisse actuelle » (depuis ' + (cd.depuis ? dateFr(cd.depuis) : "le début") + ').</p>' +
    lc("Caisse de départ", fcfa(cd.depart)) + lc("+ Ventes encaissées", fcfa(cd.ventes), "pos") + (cd.rendu ? lc("+ Argent rendu (livreurs, clients)", fcfa(cd.rendu), "pos") : "") + (cd.nonEncaisse ? lc("(Vendu mais pas encore payé : " + fcfa(cd.nonEncaisse) + ", non compté)", "") : "") + lc("− Production (coût des lots)", fcfa(cd.production), "neg") + lc("− Dépenses", fcfa(cd.depenses), "neg") +
    (cd.achats ? lc("− Achats de marchandises", fcfa(cd.achats), "neg") : "") + (cd.apports ? lc("+ Apports d'argent", fcfa(cd.apports), "pos") : "") + (cd.remboursements ? lc("− Remboursements d'apport", fcfa(cd.remboursements), "neg") : "") + (cd.emprunts ? lc("+ Argent emprunté (à rembourser)", fcfa(cd.emprunts), "pos") : "") + (cd.rembEmprunts ? lc("− Remboursements d'emprunts", fcfa(cd.rembEmprunts), "neg") : "") +
    '<div class="rang" style="font-weight:800"><span>= Caisse actuelle</span><b>' + fcfa(b.caisse) + '</b></div>' +
    '<p class="astuce" style="margin-top:10px">Sur la période affichée : ventes ' + fcfa(b.ca) + ' − argent sorti ' + fcfa(b.sortiesPeriode) + ' (dépenses ' + fcfa(b.charges) + ' + production ' + fcfa(b.production) + (b.achats ? ' + achats ' + fcfa(b.achats) : "") + ') = <b class="' + (b.fluxPeriode >= 0 ? "pos" : "neg") + '">' + signe(b.fluxPeriode) + '</b>.</p>' +
    '<p class="astuce">La caisse monte quand vous vendez et descend quand vous produisez ou dépensez. Pour le <b>résultat net</b>, la production ne compte qu\'au fur et à mesure que les glaces se vendent (coût des produits vendus : ' + fcfa(b.cout) + ') : sinon vous seriez « en perte » le jour où vous produisez, alors que le stock vaut de l\'argent.</p>';
  h += repliable("Détail de la caisse", det);
  if (b.resteADuTotal > 0) h += repliable("Argent à récupérer : " + fcfa(b.resteADuTotal), blocDettes(v, ""));
  if (b.livraisonPacks > 0) h += '<div class="carte"><h3>Livraison incluse dans les packs</h3><div class="rang"><span>Surplus encaissé en plus des pots</span><b>' + fcfa(b.livraisonPacks) + '</b></div><p class="astuce">Les livreurs remettent le prix complet du pack. Les pots comptent au prix normal (ventes, stock, caisse) ; ce surplus est à part. Notez la part du livreur dans Ajouter › Dépense si vous voulez la suivre.</p></div>';

  var jours = b.parJour.slice(-14), max = Math.max.apply(null, [1].concat(jours.map(function (j) { return j.ca; })));
  h += repliable("Ventes par jour", jours.length ? jours.map(function (j) {
    return '<div class="ligne-j"><span>' + esc(dateFr(j.date)) + '</span><div class="bar" style="width:' + Math.max(2, Math.round(j.ca / max * 100)) + '%"></div><b style="text-align:right">' + fcfa(j.ca) + '</b></div>';
  }).join("") : '<p class="gris">Aucune vente sur cette période.</p>');
  h += repliable("Par produit", b.parProduit.length ? '<table><tr><th>Produit</th><th class="n">Qté</th><th class="n">CA</th><th class="n">Marge</th></tr>' + b.parProduit.map(function (p) { return '<tr><td>' + esc(p.nom) + '</td><td class="n">' + p.qte + '</td><td class="n">' + fcfa(p.ca) + '</td><td class="n ' + (p.marge >= 0 ? "pos" : "neg") + '">' + fcfa(p.marge) + '</td></tr>'; }).join("") + '</table>' : '<p class="gris">Rien pour le moment.</p>');
  h += repliable("Par point de vente", b.parPoint.length ? '<table><tr><th>Point</th><th class="n">Qté</th><th class="n">CA</th></tr>' + b.parPoint.map(function (p) { return '<tr><td>' + esc(p.nom) + '</td><td class="n">' + p.qte + '</td><td class="n">' + fcfa(p.ca) + '</td></tr>'; }).join("") + '</table>' : '<p class="gris">Rien pour le moment.</p>');
  if (b.parVendeur && b.parVendeur.length) h += repliable("Par vendeur (caisse)", '<table>' + b.parVendeur.map(function (p) { return '<tr><td>' + esc(p.nom) + '</td><td class="n">' + p.qte + ' pièces</td><td class="n">' + fcfa(p.ca) + '</td></tr>'; }).join("") + '</table>');
  h += repliable("Dépenses par catégorie", b.parCategorie.length || b.production ? '<table>' + b.parCategorie.map(function (p) { return '<tr><td>' + esc(p.nom) + '</td><td class="n">' + fcfa(p.total) + '</td></tr>'; }).join("") + (b.production ? '<tr><td>Production (lots)</td><td class="n">' + fcfa(b.production) + '</td></tr>' : "") + '</table>' : '<p class="gris">Aucune dépense.</p>');
  var autres = '<div class="rang"><span>Pertes, offerts (au coût)</span><b>' + fcfa(b.pertes) + '</b></div><div class="rang"><span>Valeur du stock (au coût)</span><b>' + fcfa(b.valeurStock) + '</b></div><div class="rang"><span>Coût des produits vendus</span><b>' + fcfa(b.cout) + '</b></div>';
  if (b.achats) autres += '<div class="rang"><span>Achats de marchandises à revendre</span><b>' + fcfa(b.achats) + '</b></div>';
  if (b.dette > 0 || b.emprunts) autres += '<div class="rang"><span>Dette à rembourser (emprunts)</span><b style="color:#b3261e">' + fcfa(b.dette) + '</b></div>';
  if (b.apports || b.remboursements) autres += '<div class="rang"><span>Apports d\'argent' + (b.remboursements ? " · remboursés" : "") + '</span><b>' + fcfa(b.apports) + (b.remboursements ? " · " + fcfa(b.remboursements) : "") + '</b></div>';
  h += repliable("Autres chiffres", autres);
  return h;
}

/* ----- Ajouter : un seul écran de choix, puis le formulaire voulu ----- */
function vAjout(v) {
  if (!E.saisie) {
    var T = [["production", "🍦", "Production", "J'ai produit des glaces"], ["soir", "🌙", "Reste du soir", "Compter ce qu'il reste"], ["vente", "🛒", "Vente", "Noter ou revoir les ventes"], ["depense", "💸", "Dépense", "Frais, publicité, apport d'argent"], ["perte", "🗑️", "Perte ou offert", "Gâté, offert, dégustation"]];
    return '<p class="astuce">Que voulez-vous noter ?</p><div class="tuiles-ajout">' + T.map(function (t) { return '<button type="button" data-s="saisie" data-v="' + t[0] + '"><i>' + t[1] + '</i><b>' + t[2] + '</b><small>' + t[3] + '</small></button>'; }).join("") + '</div>';
  }
  var corps = { production: vProduction, soir: vSoir, vente: function (x) { return vVentes(x, "vente"); }, perte: function (x) { return vVentes(x, "perte"); }, depense: vDepenses }[E.saisie](v);
  return retour("Ajouter", "saisie", "") + corps;
}

/* ----- Équipe : une caisse par personne ----- */
var nomPoste = function (p) { return p === "livreur" ? "Livreur" : "Caissier"; };
function lienDe(m) { return m && m.lien ? location.origin + "/caisse.html?c=" + m.lien : ""; }
function lireEq() {
  if (!E.eq) return;
  document.querySelectorAll("[data-eq-i]").forEach(function (e) {
    var i = +e.getAttribute("data-eq-i"), k = e.getAttribute("data-eq-k"); if (!E.eq[i]) return;
    E.eq[i][k] = e.type === "checkbox" ? e.checked : e.value;
  });
}
function statsMembre(v, id, du, au) {
  var dans = function (d) { return (!du || d >= du) && (!au || d <= au); };
  var recus = (v.recus || []).filter(function (r) { return r.vid === id && dans(r.date); });
  var deps = (v.depenses || []).filter(function (d) { return d.vid === id && dans(d.date); });
  var livs = (v.livraisons || []).filter(function (l) { return l.livreurId === id && dans(l.date); });
  var parMode = {}, total = 0;
  recus.forEach(function (r) { parMode[r.paiement] = (parMode[r.paiement] || 0) + r.total; total += r.total; });
  livs.forEach(function (l) { var k = l.mode || "Espèces"; parMode[k] = (parMode[k] || 0) + l.total; total += l.total; });
  return { recus: recus, deps: deps, livs: livs, parMode: parMode, total: total, depTotal: deps.reduce(function (s, d) { return s + (Number(d.montant) || 0); }, 0), nb: recus.length + livs.length };
}
/* ----- Dépôts Orange Money / Wave reçus sur votre téléphone ----- */
function blocDepots(v) {
  var l = v.depots || [], att = l.filter(function (x) { return x.statut === "attente"; }), faits = l.filter(function (x) { return x.statut === "range"; }).slice(0, 5);
  var membres = (v.equipe || []).filter(function (m) { return m.actif !== false; });
  var h = '<div class="carte"><h3>Dépôts reçus sur votre téléphone' + (att.length ? ' <span class="badge badge-rouge">' + att.length + '</span>' : '') + '</h3><p class="astuce">Chaque dépôt (SMS Orange Money / Wave) attend votre décision : il ne compte nulle part avant. Le site propose à quoi il correspond ; vous validez ou changez.</p>';
  if (!att.length) h += '<p class="gris">Aucun dépôt en attente.</p>';
  h += att.map(function (x) {
    var p = x.propose, opts = (p ? '<option value="' + esc(p.type + ":" + (p.id || "")) + '">Proposé : ' + esc(p.nom || p.type) + '</option>' : '<option value="">Choisir…</option>') +
      membres.map(function (m) { return '<option value="livreur:' + esc(m.id) + '">Dette de ' + esc(m.nom) + '</option>'; }).join("") + '<option value="client:">Un client à crédit…</option><option value="autre:">Autre (sans lien)</option>';
    return '<div class="formulaire" style="margin:8px 0"><b>' + fcfa(x.montant) + ' · ' + esc(x.mode) + '</b><br><span class="gris">' + esc(x.de || "Expéditeur inconnu") + (x.num ? ' · ' + esc(x.num) : '') + ' · ' + esc(dateFr(x.date)) + (x.source === "main" ? ' · noté à la main' : '') + '</span>' +
      (p ? '<br><span class="pos"><b>Le site pense :</b> ' + esc(p.nom || p.type) + ' (' + esc(p.raison || "") + ')</span>' : '<br><span class="gris">Le site ne reconnaît pas ce dépôt.</span>') +
      (x.alerteSolde ? '<div class="alerte rouge" style="margin-top:6px">Le solde du SMS ne colle pas (écart ' + fcfa(Math.abs(x.alerteSolde)) + '). Un SMS manque peut-être, ou un retrait a eu lieu.</div>' : '') +
      '<select id="dp-' + esc(x.id) + '" style="margin-top:6px">' + opts + '</select>' +
      '<div class="grille2" style="margin-top:6px"><button class="btn btn-vert btn-petit" type="button" data-s="dp-ranger" data-id="' + esc(x.id) + '">Valider</button><button class="btn btn-clair btn-petit" type="button" data-s="dp-rejeter" data-id="' + esc(x.id) + '">Mettre de côté</button></div>' +
      '<button class="btn btn-contour btn-petit btn-bloc" type="button" style="margin-top:6px" data-s="dp-sup" data-id="' + esc(x.id) + '">Supprimer</button></div>';
  }).join("");
  if (faits.length) h += '<p class="astuce" style="margin-top:8px">Derniers dépôts rangés :</p>' + faits.map(function (x) { return '<div class="rang" style="flex-wrap:wrap"><span>' + fcfa(x.montant) + ' · ' + esc(x.de || x.mode) + '<br><small class="gris">→ ' + esc((x.cible && x.cible.nom) || "") + '</small></span><button class="btn btn-clair btn-petit" type="button" data-s="dp-annuler" data-id="' + esc(x.id) + '">Annuler</button></div>'; }).join("");
  h += '<p class="astuce" style="margin-top:10px">Un dépôt n\'est pas arrivé tout seul ? Notez-le (ou collez le SMS) :</p><div class="grille2"><input id="dp-mt" type="number" inputmode="numeric" min="1" placeholder="Montant (F)"><select id="dp-mode"><option>Orange Money</option><option>Wave</option></select></div><input id="dp-de" type="text" maxlength="40" placeholder="Nom de celui qui a déposé (facultatif)" style="margin-top:6px"><button class="btn btn-brun btn-petit btn-bloc" type="button" style="margin-top:6px" data-s="dp-ajouter">Noter ce dépôt</button><textarea id="dp-sms" rows="2" placeholder="Ou collez ici le SMS reçu" style="margin-top:8px"></textarea><button class="btn btn-clair btn-petit btn-bloc" type="button" style="margin-top:6px" data-s="dp-coller">Lire ce SMS</button>';
  var sm = v.sms, url = location.origin + "/api/caisse";
  h += repliable("Réception automatique des SMS (Android)", '<p class="astuce">Une application sur votre téléphone envoie chaque SMS « Vous avez reçu… » au site. ' + (sm && sm.cle ? 'Clé créée : <b>' + (sm.actif ? "active" : "arrêtée") + '</b>.' : 'Pas encore activée.') + '</p>' +
    (sm && sm.cle ? '<label>Adresse à donner à l\'application</label><input type="text" readonly value="' + esc(url) + '"><label>Modèle du message (JSON)</label><textarea readonly rows="3">{"action":"sms_recu","cle":"' + esc(sm.cle) + '","text":"%text%","from":"%from%"}</textarea><div class="grille2" style="margin-top:6px"><button class="btn btn-clair btn-petit" type="button" data-s="sms-copier">Copier le modèle</button><button class="btn btn-clair btn-petit" type="button" data-s="sms-' + (sm.actif ? "off" : "on") + '">' + (sm.actif ? "Arrêter" : "Reprendre") + '</button></div><button class="btn btn-contour btn-petit btn-bloc" type="button" style="margin-top:6px" data-s="sms-creer">Nouvelle clé (l\'ancienne s\'arrête)</button>' : '<button class="btn btn-brun btn-petit btn-bloc" type="button" data-s="sms-creer">Créer la clé</button>'));
  return h + '</div>';
}

/* ----- Bilan du jour : ce que le site sait, sans rien inventer ----- */
function blocBilanJour(v) {
  var auj = jourJ(0), ventes = (v.ventes || []).filter(function (x) { return x.date === auj; });
  var somme = function (a, f) { return a.reduce(function (t, x) { return t + (Number(f(x)) || 0); }, 0); };
  var vus = ventes.filter(function (x) { return x.source === "comptage"; }), notes = ventes.filter(function (x) { return x.source !== "comptage"; });
  var depR = (v.depots || []).filter(function (x) { return x.statut === "range" && x.date === auj; }), depA = (v.depots || []).filter(function (x) { return x.statut === "attente"; });
  var remR = (v.remises || []).filter(function (x) { return x.statut === "recu" && x.date === auj && !x.kind; });
  var encs = (v.encaissements || []).filter(function (x) { return x.date === auj; });
  var l = function (t, val, cl, note) { return '<div class="rang"><span>' + t + (note ? '<small class="gris">' + note + '</small>' : '') + '</span><b class="' + (cl || "") + '">' + val + '</b></div>'; };
  var h = '<div class="carte"><h3>Bilan du jour · ' + esc(dateFr(auj)) + '</h3>';
  h += l("Ventes notées par l\'équipe", fcfa(somme(notes, function (x) { return x.montant; })), "", somme(notes, function (x) { return x.qte; }) + " pots");
  h += l("Pots sans note, vus au comptage du stock", fcfa(somme(vus, function (x) { return x.montant; })), vus.length ? "neg" : "", somme(vus, function (x) { return x.qte; }) + " pots : à expliquer" );
  h += '<p class="astuce" style="margin-top:8px">Argent reçu aujourd\'hui</p>';
  h += l("Liquide remis par l\'équipe", fcfa(somme(remR, function (x) { return x.montant; })));
  h += l("Dépôts Orange / Wave rangés", fcfa(somme(depR, function (x) { return x.montant; })), "pos", depR.length + " dépôt" + (depR.length > 1 ? "s" : ""));
  if (depA.length) h += l("Dépôts à ranger", fcfa(somme(depA, function (x) { return x.montant; })), "neg", "voir « Dépôts » dans Équipe");
  h += l("Rendu par livreurs et clients", fcfa(somme(encs, function (x) { return x.montant; })));
  h += l("Encore dû (livreurs, clients)", fcfa(v.bilan.resteADuTotal || 0), (v.bilan.resteADuTotal || 0) > 0 ? "neg" : "");
  return h + '<p class="astuce">Ces chiffres viennent de ce qui a été noté et validé. Ce qui reste « sans note » ou « à ranger » est ce qu\'il faut encore expliquer.</p></div>';
}

/* ----- À valider : ce que la caissière envoie (ventes, production, comptage du soir) ----- */
function groupesAttente(v, vid) {
  var g = {};
  (v.recus || []).filter(function (r) { return r.attente && (!vid || r.vid === vid); }).forEach(function (r) { var liv = r.du && r.du.type === "livreur" ? r.du : null, k = r.vid + "|" + r.date + "|" + (liv ? liv.id : ""); (g[k] = g[k] || { vid: r.vid, date: r.date, vendeur: r.vendeur, livreur: liv, recus: [] }).recus.push(r); });
  return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}
function livAttente(v, vid) { return (v.livraisons || []).filter(function (l) { return l.attente && (!vid || l.livreurId === vid); }); }
function nbAValider(v) { return (v.depots || []).filter(function (x) { return x.statut === "attente"; }).length +  (v.remises || []).filter(function (x) { return x.statut === "attente"; }).length + groupesAttente(v).length + (v.lotsProp || []).length + (v.propositions || []).length + livAttente(v).length; }
function ligneRecuAttente(r) {
  return '<div class="rang"><div class="g"><b>' + heureFr(r.heure) + ' · ' + fcfa(r.total) + '</b><small>' + r.lignes.map(function (l) { return l.qte + " × " + esc(l.nom); }).join(", ") + '<br>' + esc(r.paiement) +
    (r.du ? ' · <b>' + (r.du.type === "livreur" ? "dû par " + esc(r.du.nom || "le livreur") : "à rendre") + (r.du.echeance ? " avant le " + esc(dateFr(r.du.echeance)) : "") + '</b>' : "") + (r.avisLivreur ? '<br><b class="' + (r.avisLivreur.avis === 'ok' ? 'pos' : 'neg') + '">' + (r.avisLivreur.avis === 'ok' ? 'Le livreur confirme ✓' : 'Le livreur conteste : ' + esc(r.avisLivreur.note || '')) + '</b>' : '') + '</small></div><div style="text-align:right">' +
    (r.du ? '<button class="btn btn-brun btn-petit" type="button" data-s="recu-paye" data-id="' + esc(r.id) + '">Payé en espèces</button><br><button class="btn btn-clair btn-petit" type="button" data-s="recu-paye-om" data-id="' + esc(r.id) + '">Payé Orange/Wave</button><br>' : "") +
    '<button class="btn btn-clair btn-petit" type="button" data-s="supprimer-recu" data-id="' + esc(r.id) + '">Supprimer</button></div></div>';
}
function blocAValider(v, vid) {
  var gs = groupesAttente(v, vid), lp = (v.lotsProp || []).filter(function (x) { return !vid || x.vid === vid; }), pr = (v.propositions || []).filter(function (x) { return !vid || x.vid === vid; });
  var lv = livAttente(v, vid);
  if (!gs.length && !lp.length && !pr.length && !lv.length) return "";
  var noms = {}; v.produits.forEach(function (x) { noms[x.id] = x.nom; });
  var theo = {}; v.stock.forEach(function (x) { theo[x.id] = x.theorique; });
  var h = '<div class="carte"><h3>À valider <span class="badge badge-rouge">' + (gs.length + lp.length + pr.length + lv.length) + '</span></h3><p class="astuce">Ce que la caissière a envoyé. <b>Rien de tout ça n\'est encore compté dans la caisse ni dans les chiffres.</b> Vérifiez, corrigez (supprimez ou changez), puis validez.</p>';
  lv.forEach(function (l) {
    var opt = function (m) { return '<option' + (l.mode === m ? " selected" : "") + '>' + m + '</option>'; };
    h += '<div class="formulaire" style="margin:8px 0"><b>Livraison de ' + esc(l.livreur || "") + ' · ' + fcfa(l.total) + '</b><br><span class="gris">' + esc(l.client || "") + ' · ' + esc(dateFr(l.date)) + '<br>' + esc(l.resume || "") + '<br>Il dit avoir été payé : <b>' + esc(l.mode || "Espèces") + '</b></span>' +
      '<label for="lm-' + esc(l.id) + '">Paiement à retenir</label><select id="lm-' + esc(l.id) + '">' + opt("Espèces") + opt("Orange Money") + opt("Wave") + '</select>' +
      '<p class="astuce">Validez seulement si vous avez bien reçu l\'argent (en main, ou sur le 65 12 09 02 pour Orange Money / Wave).</p>' +
      '<div class="grille2"><button class="btn btn-vert btn-petit" type="button" data-s="liv-ok" data-id="' + esc(l.id) + '">Argent reçu</button><button class="btn btn-brun btn-petit" type="button" data-s="liv-du" data-id="' + esc(l.id) + '">Pas reçu : il me doit</button></div>' +
      '<button class="btn btn-clair btn-petit btn-bloc" type="button" style="margin-top:6px" data-s="liv-non" data-id="' + esc(l.id) + '">Refuser cette livraison</button></div>';
  });
  gs.forEach(function (g) {
    var tot = g.recus.reduce(function (m, r) { return m + (Number(r.total) || 0); }, 0), du = g.recus.reduce(function (m, r) { return m + (r.du ? Number(r.total) || 0 : 0); }, 0);
    h += '<div class="formulaire" style="margin:8px 0"><b>' + (g.livreur ? 'Produits remis à ' + esc(g.livreur.nom || "un livreur") + ' par ' + esc(g.vendeur) : 'Ventes de ' + esc(g.vendeur)) + ' · ' + esc(dateFr(g.date)) + '</b><br><span class="gris">' + g.recus.length + ' reçu' + (g.recus.length > 1 ? "s" : "") + ' · total ' + fcfa(tot) + (du ? ' · dont à rendre plus tard ' + fcfa(du) : "") + '</span>' + g.recus.map(ligneRecuAttente).join("") +
      '<button class="btn btn-vert btn-petit btn-bloc" type="button" style="margin-top:8px" data-s="valider-jour" data-vid="' + esc(g.vid) + '" data-date="' + esc(g.date) + '" data-duid="' + esc(g.livreur ? g.livreur.id : "") + '">' + (g.livreur ? "Valider ce que " + esc(g.livreur.nom || "le livreur") + " a pris" : "Valider cette journée") + '</button></div>';
  });
  lp.forEach(function (p) {
    h += '<div class="formulaire" style="margin:8px 0"><b>Production notée par ' + esc(p.vendeur) + ' · ' + esc(dateFr(p.date)) + '</b>' + p.lignes.map(function (l) { return '<div class="ligne-edit"><span>' + esc(noms[l.produitId] || l.produitId) + '</span><input type="number" inputmode="numeric" min="0" data-pl="' + esc(p.id) + '" data-pid="' + esc(l.produitId) + '" value="' + l.qte + '"></div>'; }).join("") +
      '<label for="pc-' + esc(p.id) + '">Coût de la production (F)</label><input type="number" inputmode="numeric" min="0" id="pc-' + esc(p.id) + '" value="' + (p.cout || "") + '" placeholder="À compléter">' +
      '<div class="grille2" style="margin-top:8px"><button class="btn btn-vert btn-petit" type="button" data-s="prod-ok" data-id="' + esc(p.id) + '">Valider</button><button class="btn btn-clair btn-petit" type="button" data-s="prod-non" data-id="' + esc(p.id) + '">Refuser</button></div></div>';
  });
  pr.forEach(function (p) {
    h += '<div class="formulaire" style="margin:8px 0"><b>Reste en stock compté par ' + esc(p.vendeur) + ' · ' + esc(dateFr(p.date)) + '</b><p class="astuce">À droite : ce que l\'application attendait. Changez un chiffre si besoin.</p>' + p.items.map(function (l) {
      var t = theo[l.produitId], diff = t != null && t !== l.restant;
      return '<div class="ligne-edit"><span>' + esc(noms[l.produitId] || l.produitId) + '<small class="gris"> attendu ' + (t != null ? t : "?") + '</small></span><input type="number" inputmode="numeric" min="0" data-cl="' + esc(p.id) + '" data-pid="' + esc(l.produitId) + '" value="' + l.restant + '" style="' + (diff ? "border-color:#c62828" : "") + '"></div>';
    }).join("") +
      blocPacksSoir(v, p.id) + '<div class="grille2" style="margin-top:8px"><button class="btn btn-vert btn-petit" type="button" data-s="compt-ok" data-id="' + esc(p.id) + '">Valider le comptage</button><button class="btn btn-clair btn-petit" type="button" data-s="compt-non" data-id="' + esc(p.id) + '">Refuser</button></div></div>';
  });
  return h + '</div>';
}
/* ----- Argent à récupérer : livreurs et clients qui doivent encore de l'argent ----- */
function blocDettes(v, vid) {
  var cr = ((v.bilan && v.bilan.creances) || []).filter(function (c) { return c.reste > 0 && (!vid || c.id === vid); });
  var encs = (v.encaissements || []).filter(function (e) { return !vid || e.deId === vid; }).slice(0, 6);
  if (!cr.length && !encs.length) return "";
  var h = '<p class="astuce">Produits remis aux livreurs ou vendus à crédit, validés par vous. Quand quelqu\'un vous rend de l\'argent, notez-le ici : la caisse monte et ce qu\'il doit baisse. Le livreur voit lui-même ce qu\'il doit.</p>';
  h += cr.map(function (c, i) {
    var retard = c.echeance && c.echeance < jourJ(0);
    return '<div class="rang" style="align-items:flex-start"><div class="g"><b>' + esc(c.nom || "?") + '</b><small>' + (c.type === "livreur" ? "Livreur" : "Client à crédit") + ' · doit ' + fcfa(c.du) + (c.paye ? ", rendu " + fcfa(c.paye) : "") + (c.echeance ? ' · pour le ' + esc(dateFr(c.echeance)) : "") + (retard ? ' <span class="badge badge-rouge">En retard</span>' : "") + '</small>' +
      '<div style="display:flex;gap:6px;margin-top:6px"><input type="number" inputmode="numeric" min="1" id="enc-' + i + '" placeholder="Montant rendu" style="flex:1"><button class="btn btn-vert btn-petit" type="button" data-s="encaisse" data-i="' + i + '" data-vid="' + (vid ? "1" : "") + '">Il m\'a remis</button></div></div><b class="neg">' + fcfa(c.reste) + '</b></div>';
  }).join("");
  if (encs.length) h += '<p class="astuce" style="margin-top:8px">Derniers paiements reçus :</p>' + encs.map(function (e) { return '<div class="rang"><span>' + esc(dateFr(e.date)) + ' · ' + esc(e.deNom || e.deId) + '</span><span><b class="pos">+' + fcfa(e.montant) + '</b> <button class="btn btn-clair btn-petit" type="button" data-s="enc-sup" data-id="' + esc(e.id) + '">Annuler</button></span></div>'; }).join("");
  return h;
}
function blocComptesEsp(v, vid) {
  var l = (v.comptesEsp || []).filter(function (x) { return (!vid || x.vid === vid) && x.date >= jourJ(-7); });
  var rem = (v.remises || []).filter(function (x) { return (!vid || x.vid === vid) && x.date >= jourJ(-7); }).sort(function (a, b) { return a.cree < b.cree ? 1 : -1; });
  if (!l.length && !rem.length && !vid) return "";
  var h = '<div class="carte"><h3>Argent liquide de l\'équipe</h3><p class="astuce">Attendu = ce qu\'il restait au dernier comptage + espèces encaissées − argent déjà remis (main, Orange, Wave).</p>';
  h += l.map(function (x) {
    var d = x.detail || {}, tranche = x.statut === "accepte" ? ' <span class="tag ok">Accepté</span>' : x.statut === "corrige" ? ' <span class="tag ok">Corrigé</span>' : "";
    return '<div class="rang" style="flex-wrap:wrap"><span>' + esc(x.vendeur) + ' · ' + esc(dateFr(x.date)) + tranche + '<br><small class="gris">attendu ' + fcfa(x.attendu) + ' · compté ' + fcfa(x.compte) + (d.remises ? ' · déjà remis ' + fcfa(d.remises) : '') + '</small></span><b class="' + (x.ecart < 0 && x.statut !== "accepte" ? "neg" : x.ecart > 0 ? "pos" : "") + '">' + (x.ecart === 0 ? "Juste ✓" : (x.ecart < 0 ? "Manque " : "+") + fcfa(Math.abs(x.ecart))) + '</b>' +
      '<div class="grille2" style="width:100%;margin-top:6px"><button class="btn btn-brun btn-petit" type="button" data-s="ec-ok" data-id="' + esc(x.id) + '">Accepter</button><button class="btn btn-clair btn-petit" type="button" data-s="ec-cor" data-id="' + esc(x.id) + '">Corriger</button></div>' +
      '<button class="btn btn-contour btn-petit" type="button" data-s="ec-sup" data-id="' + esc(x.id) + '" style="width:100%;margin-top:6px">Supprimer ce comptage</button></div>';
  }).join("");
  if (rem.length) h += '<p class="astuce" style="margin-top:10px">Argent déjà remis au responsable :</p>' + rem.map(function (x) {
    var kindLbl = x.kind === "dette" ? "Paiement de sa dette · " : x.kind === "note" ? "Remarque · " : "";
    var tag = x.statut === "recu" ? '<span class="tag ok">Reçu</span>' : x.statut === "refuse" ? '<span class="tag ko">Refusé</span>' : '<span class="tag att">À confirmer</span>';
    return '<div class="rang" style="flex-wrap:wrap"><span>' + esc(x.vendeur) + ' · ' + esc(dateFr(x.date)) + ' · ' + kindLbl + esc(x.mode) + ' ' + tag + (x.note ? '<br><small class="gris">' + esc(x.note) + '</small>' : '') + '</span><b>' + (x.kind === "note" ? "" : fcfa(x.montant)) + '</b>' +
      '<div class="grille2" style="width:100%;margin-top:6px">' + (x.statut !== "recu" ? '<button class="btn btn-brun btn-petit" type="button" data-s="rm-ok" data-id="' + esc(x.id) + '">Bien reçu</button>' : '') + (x.statut !== "refuse" ? '<button class="btn btn-clair btn-petit" type="button" data-s="rm-non" data-id="' + esc(x.id) + '">Pas reçu</button>' : '') + '<button class="btn btn-contour btn-petit" type="button" data-s="rm-sup" data-id="' + esc(x.id) + '">Supprimer</button></div></div>';
  }).join("");
  if (vid) h += '<p class="astuce" style="margin-top:10px">J\'ai déjà pris de l\'argent chez cette personne :</p><div class="grille2"><input id="rm-mt" type="number" inputmode="numeric" min="1" placeholder="Montant (F)"><select id="rm-mode"><option>Main à main</option><option>Orange Money</option><option>Wave</option></select></div><button class="btn btn-brun btn-petit" type="button" data-s="rm-add" data-vid="' + esc(vid) + '" style="width:100%;margin-top:6px">Noter cet argent pris</button>';
  return h + '</div>';
}
function blocPaiements(v, vid) {
  var att = (v.livraisons || []).filter(function (l) { return l.aConfirmer && (!vid || l.livreurId === vid); })
    .concat((v.recus || []).filter(function (r) { return recuAConfirmer(r) && (!vid || r.vid === vid); }).map(function (r) { return { id: r.id, total: r.total, livreur: r.vendeur, client: "Vente en caisse", date: r.date }; }));
  if (!att.length) return "";
  return '<div class="carte"><h3>Paiements à confirmer <span class="badge badge-rouge">' + att.length + '</span></h3><p class="astuce">Orange Money, Wave ou payé au responsable : à confirmer. Vérifiez sur votre téléphone (65 12 09 02) : si l\'argent n\'y est pas, appuyez sur « Pas reçu », la personne devra vous le remettre en espèces.</p>' + att.map(function (l) {
    return '<div class="formulaire" style="margin:8px 0"><b>' + fcfa(l.total) + '</b> · ' + esc(l.livreur || "") + '<br><span class="gris">' + esc(l.client || "") + ' · ' + esc(dateFr(l.date)) + '</span>' +
      '<div class="grille2" style="margin-top:8px"><button class="btn btn-brun btn-petit" type="button" data-s="pai-ok" data-id="' + esc(l.id) + '">Bien reçu</button><button class="btn btn-clair btn-petit" type="button" data-s="pai-non" data-id="' + esc(l.id) + '">Pas reçu</button></div></div>';
  }).join("") + '</div>';
}
function blocDemandes(v, vid) {
  var tout = (v.demandes || []).filter(function (d) { return !vid || d.vid === vid; });
  var att = tout.filter(function (d) { return d.statut === "attente"; }), faites = tout.filter(function (d) { return d.statut !== "attente"; }).slice(0, 8);
  if (!att.length && !vid) return "";
  var h = '<div class="carte"><h3>Demandes de dépense' + (att.length ? ' <span class="badge badge-rouge">' + att.length + '</span>' : '') + '</h3>';
  h += att.length ? att.map(function (d) {
    return '<div class="formulaire" style="margin:8px 0"><b>' + fcfa(d.montant) + '</b> · ' + esc(d.vendeur) + '<br><span class="gris">' + esc(d.motif) + ' · ' + esc(dateFr(d.date)) + '</span>' +
      '<label>Catégorie si acceptée</label><select id="dc-' + esc(d.id) + '">' + categoriesDepense(v).map(function (c) { return '<option' + (c === "Autre dépense" ? " selected" : "") + '>' + esc(c) + '</option>'; }).join("") + '</select>' +
      '<div class="grille2" style="margin-top:8px"><button class="btn btn-brun btn-petit" type="button" data-s="dem-ok" data-id="' + esc(d.id) + '">Accepter</button><button class="btn btn-clair btn-petit" type="button" data-s="dem-non" data-id="' + esc(d.id) + '">Refuser</button></div></div>';
  }).join("") : '<p class="gris">Aucune demande en attente.</p>';
  if (faites.length) h += '<p class="astuce" style="margin-top:10px">Déjà traitées :</p>' + faites.map(function (d) { return '<div class="rang"><span>' + esc(d.vendeur) + ' · ' + esc(d.motif) + '</span><b>' + fcfa(d.montant) + ' ' + (d.statut === "accepte" ? "✓" : "✕") + '</b></div>'; }).join("");
  return h + '</div>';
}
function heureFr(iso) { var hh = new Date(iso); return ("0" + hh.getHours()).slice(-2) + ":" + ("0" + hh.getMinutes()).slice(-2); }
function ligneRecu(r, archive) {
  return '<div class="rang"><div class="g"><b>' + esc(dateFr(r.date)) + ' ' + heureFr(r.heure) + ' · ' + esc(r.vendeur) + '</b><small>' + r.lignes.map(function (l) { return l.qte + " × " + esc(l.nom) + (l.detail ? " (" + esc(l.detail) + ")" : ""); }).join(", ") + '<br>' + esc(r.paiement) + (r.numPaiement ? " · " + esc(r.numPaiement) : "") + (r.note ? " · " + esc(r.note) : "") + '</small></div><div style="text-align:right"><b>' + fcfa(r.total) + '</b><br>' +
    (archive ? '<button class="btn btn-brun btn-petit" type="button" data-s="archiver" data-t="recu" data-etat="0" data-id="' + esc(r.id) + '">Restaurer</button> <button class="btn btn-clair btn-petit" type="button" data-s="supprimer-recu" data-id="' + esc(r.id) + '">Supprimer</button>'
      : '<button class="btn btn-brun btn-petit" type="button" data-s="archiver" data-t="recu" data-etat="1" data-id="' + esc(r.id) + '">Archiver</button> <button class="btn btn-clair btn-petit" type="button" data-s="supprimer-recu" data-id="' + esc(r.id) + '">Supprimer</button>') + '</div></div>';
}
function ligneDepense(d, archive) {
  var plus = d.classe === "apport" || d.classe === "emprunt";
  if (d.auto) return '<div class="rang"><div class="g"><b>' + esc(d.description || d.categorie) + '</b><small>' + esc(dateFr(d.date)) + ' · ' + esc(d.categorie) + (d.vendeur ? " · " + esc(d.vendeur) : "") + ' · automatique, liée à la vente</small></div><div style="text-align:right"><b>' + fcfa(d.montant) + '</b></div></div>';
  return '<div class="rang"><div class="g"><b>' + esc(d.description || d.categorie) + '</b><small>' + esc(dateFr(d.date)) + ' · ' + esc(d.categorie) + (d.vendeur ? " · " + esc(d.vendeur) : "") + (d.mode ? " · " + esc(d.mode) : "") + '</small></div><div style="text-align:right"><b class="' + (plus ? "pos" : "") + '">' + (plus ? "+" : "") + fcfa(d.montant) + '</b><br>' +
    (archive ? '<button class="btn btn-brun btn-petit" type="button" data-s="archiver" data-t="depense" data-etat="0" data-id="' + esc(d.id) + '">Restaurer</button> <button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="depense" data-id="' + esc(d.id) + '">Supprimer</button>'
      : '<button class="btn btn-brun btn-petit" type="button" data-s="archiver" data-t="depense" data-etat="1" data-id="' + esc(d.id) + '">Archiver</button> <button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="depense" data-id="' + esc(d.id) + '">Supprimer</button>') + '</div></div>';
}
function blocArchives(v, vid) {
  var ar = (v.archives || {}), rs = (ar.recus || []).filter(function (r) { return !vid || r.vid === vid; }), ds = (ar.depenses || []).filter(function (d) { return !vid || d.vid === vid; });
  var h = '<div class="formulaire" style="margin-bottom:12px"><b>Alléger les écrans</b><p class="astuce">Cache les anciens reçus déjà validés et payés. <b>Le chiffre d\'affaires, la caisse, le stock et les dettes ne changent pas.</b> Téléchargez d\'abord une sauvegarde (Plus → Sauvegarde).</p><label for="cl-date">Cacher jusqu\'au</label><input type="date" id="cl-date" value="' + jourJ(-7) + '"><div class="grille2" style="margin-top:8px"><button class="btn btn-brun btn-petit" type="button" data-s="cloturer-periode">Cacher ces reçus</button><button class="btn btn-clair btn-petit" type="button" data-s="cloturer-annuler">Tout remontrer</button></div></div>' +
    '<p class="astuce">Les archives sont mises de côté : elles ne comptent plus dans aucun total. Vous pouvez les restaurer, ou les supprimer pour toujours.</p>';
  if (!rs.length && !ds.length) return h + '<p class="gris">Aucune archive.</p>';
  h += rs.map(function (r) { return ligneRecu(r, true); }).join("") + ds.map(function (d) { return ligneDepense(d, true); }).join("");
  h += '<button class="btn btn-clair btn-bloc" type="button" style="margin-top:10px" data-s="archives-vider" data-id="' + esc(vid || "") + '">Tout supprimer pour toujours (' + (rs.length + ds.length) + ')</button>';
  return h;
}

function carteMembre(v, m, i, auj) {
  var lien = lienDe(m), st = m.id ? statsMembre(v, m.id, auj, auj) : null;
  var h = '<div class="membre' + (m.actif === false ? " inactif" : "") + '"><div class="rang" style="border:0;padding:0 0 6px;align-items:center"><div class="g"><b>' + esc(m.nom || "Nouvelle personne") + '</b><small>' + nomPoste(m.poste) + ' · ' + esc(m.point || "") + (m.actif === false ? " · désactivé" : "") + '</small></div><span class="badge ' + (m.poste === "livreur" ? "badge-bleu" : "badge-or") + '">' + nomPoste(m.poste) + '</span></div>';
  if (E.edit === i) {
    h += '<label>Nom</label><input type="text" maxlength="40" data-eq-i="' + i + '" data-eq-k="nom" value="' + esc(m.nom) + '" placeholder="Ex : Awa">' +
      '<label>Poste</label><select data-eq-i="' + i + '" data-eq-k="poste"><option value="caissier"' + (m.poste !== "livreur" ? " selected" : "") + '>Caissier (vend au comptoir)</option><option value="livreur"' + (m.poste === "livreur" ? " selected" : "") + '>Livreur (livre les commandes du site)</option></select>' +
      '<label>Point de vente</label><select data-eq-i="' + i + '" data-eq-k="point">' + v.config.pointsVente.concat(v.config.pointsVente.indexOf(m.point) < 0 && m.point ? [m.point] : []).map(function (p) { return '<option' + (p === m.point ? " selected" : "") + '>' + esc(p) + '</option>'; }).join("") + '</select>' +
      '<label>Code personnel (4 à 12 lettres ou chiffres)</label><input type="text" maxlength="12" autocapitalize="none" autocomplete="off" data-eq-i="' + i + '" data-eq-k="code" value="' + esc(m.code || "") + '" placeholder="Laissez vide : un code est créé">' +
      '<label>Son numéro de téléphone (WhatsApp et Orange Money : sert à lui envoyer le lien et à reconnaître ses dépôts)</label><input type="tel" inputmode="tel" maxlength="20" data-eq-i="' + i + '" data-eq-k="tel" value="' + esc(m.tel || "") + '" placeholder="Ex : 70 12 34 56">' +
      '<div class="rang" style="align-items:center"><label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" data-eq-i="' + i + '" data-eq-k="actif"' + (m.actif !== false ? " checked" : "") + '> Actif</label>' + (m.id ? '<label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" data-eq-i="' + i + '" data-eq-k="nouveauLien"' + (m.nouveauLien ? " checked" : "") + '> Nouveau lien</label>' : "") + '</div>' +
      '<p class="astuce">« Nouveau lien » : l\'ancien lien ne marchera plus (utile si un téléphone est perdu). Pensez à enregistrer.</p>' +
      '<div class="grille2"><button class="btn btn-clair btn-petit" type="button" data-s="eq-fermer">Fermer</button><button class="btn btn-clair btn-petit" type="button" data-s="eq-retirer" data-i="' + i + '">Retirer cette personne</button></div>';
  } else {
    if (st) h += '<div class="rang" style="border:0;padding:2px 0"><span class="gris">Aujourd\'hui</span><b>' + fcfa(st.total) + ' · ' + st.nb + (m.poste === "livreur" ? " encaissement" : " reçu") + (st.nb > 1 ? "s" : "") + '</b></div>' + (st.depTotal ? '<div class="rang" style="border:0;padding:2px 0"><span class="gris">Dépenses acceptées</span><b>' + fcfa(st.depTotal) + '</b></div>' : "");
    h += '<div class="rang" style="border:0;padding:2px 0"><span class="gris">Code</span><b>' + esc(m.code || "—") + '</b></div>';
    if (m.id) {
      h += '<div class="grille2" style="margin-top:8px"><button class="btn btn-vert btn-petit" type="button" data-s="lien-wa" data-i="' + i + '">Envoyer son lien</button><button class="btn btn-brun btn-petit" type="button" data-s="lien-copier" data-i="' + i + '">Copier le lien</button></div>' +
        '<div class="grille2" style="margin-top:8px"><button class="btn btn-or btn-petit" type="button" data-s="fiche" data-v="' + esc(m.id) + '">Ses ventes et dépenses</button><button class="btn btn-clair btn-petit" type="button" data-s="eq-modifier" data-i="' + i + '">Modifier</button></div>';
    } else h += '<p class="astuce">Enregistrez l\'équipe pour obtenir son lien.</p><button class="btn btn-clair btn-petit" type="button" data-s="eq-modifier" data-i="' + i + '">Modifier</button>';
  }
  return h + '</div>';
}

function vEquipe(v) {
  if (!E.eq) E.eq = JSON.parse(JSON.stringify(v.equipe || []));
  if (E.fiche) { var mm = E.eq.filter(function (x) { return x.id === E.fiche; })[0]; if (mm) return vFiche(v, mm); E.fiche = null; }
  var auj = jourJ(0);
  var h = blocDepots(v) + blocAValider(v) + blocPaiements(v) + blocDemandes(v) + blocComptesEsp(v);
  h += '<div class="carte"><h3>Équipe</h3><p class="astuce">Chaque personne a <b>sa propre caisse</b> et ne voit que <b>ses</b> ventes et <b>ses</b> dépenses. Touchez « Envoyer son lien » : elle l\'ouvre sur son téléphone et sa caisse s\'ouvre toute seule.</p>';
  h += E.eq.length ? E.eq.map(function (m, i) { return carteMembre(v, m, i, auj); }).join("") : '<p class="gris">Aucune personne pour le moment. Touchez « + Ajouter une personne ».</p>';
  h += '<div class="grille2" style="margin-top:6px"><button class="btn btn-clair" type="button" data-s="eq-ajouter">+ Ajouter une personne</button><button class="btn btn-or" type="button" data-s="eq-enregistrer">Enregistrer l\'équipe</button></div></div>';
  var na = ((v.archives || {}).recus || []).length + ((v.archives || {}).depenses || []).length;
  h += repliable("Archives (" + na + ")", blocArchives(v, ""));
  var acces = '<p class="astuce">Sur le site, une petite étoile ✦ (en bas à droite de l\'accueil) mène à la caisse et à l\'administration. Elle est discrète : les clients ne la remarquent pas, et un code est demandé de toute façon.</p>' +
    '<p class="astuce">On peut aussi taper un <b>mot secret</b> dans « Suivre ma commande » : la caisse s\'ouvre.</p>' +
    '<label for="mot-caisse">Mot secret</label><input type="text" id="mot-caisse" maxlength="20" autocapitalize="none" autocomplete="off" value="' + esc(v.motCaisse || "bingo") + '"><button class="btn btn-brun btn-petit" type="button" data-s="mot-enregistrer" style="margin-top:8px">Enregistrer le mot</button>' +
    '<p class="astuce" style="margin-top:12px">Lien général de la caisse (demande le code personnel) :</p><input type="text" readonly value="' + esc(location.origin + "/caisse.html") + '" onclick="this.select()"><button class="btn btn-clair btn-petit" type="button" data-s="copier-caisse" style="margin-top:8px">Copier ce lien</button>';
  h += repliable("Autres accès à la caisse", acces);
  return h;
}

/* Fiche d'une personne : ses ventes, ses dépenses, archiver, supprimer */
function vFiche(v, m) {
  var p = periodeCourante(), st = statsMembre(v, m.id, p.du, p.au);
  var h = retour("Équipe", "fiche", "") + '<div class="carte"><h3>' + esc(m.nom) + ' · ' + nomPoste(m.poste) + '</h3><p class="astuce">' + esc(m.point || "") + ' · Seules les ventes et dépenses de cette personne sont affichées ici.</p>' + selPeriode() +
    '<div class="kpis"><div class="kpi gros"><small>' + (m.poste === "livreur" ? "Encaissé (livraisons + ventes)" : "Vendu en caisse") + '</small><b>' + fcfa(st.total) + '</b><small>' + st.nb + ' ' + (m.poste === "livreur" ? "encaissement" : "reçu") + (st.nb > 1 ? "s" : "") + '</small></div>' +
    '<div class="kpi"><small>Dépenses acceptées</small><b>' + fcfa(st.depTotal) + '</b></div><div class="kpi"><small>Espèces à recevoir</small><b>' + fcfa(st.parMode["Espèces"] || 0) + '</b></div></div>';
  var modes = Object.keys(st.parMode);
  if (modes.length) h += modes.map(function (k) { return '<div class="rang"><span>' + esc(k) + '</span><b>' + fcfa(st.parMode[k]) + '</b></div>'; }).join("");
  h += '</div>';
  h += blocAValider(v, m.id) + blocPaiements(v, m.id) + blocDemandes(v, m.id) + blocComptesEsp(v, m.id);
  var dm = blocDettes(v, m.id); if (dm) h += '<div class="carte"><h3>Ce qu\'il me doit</h3>' + dm + '</div>';
  h += '<div class="carte"><h3>Ses ventes</h3>' + (st.recus.length ? st.recus.slice(0, 150).map(function (r) { return ligneRecu(r, false); }).join("") : '<p class="gris">Aucune vente sur cette période.</p>') +
    (st.livs.length ? '<h4 style="margin:14px 0 4px">Livraisons encaissées</h4>' + st.livs.map(function (l) { return '<div class="rang"><div class="g"><b>' + esc(dateFr(l.date)) + ' · ' + esc(l.client || "") + '</b><small>' + esc(l.mode || "Espèces") + ' · modifiable dans l\'onglet Commandes</small></div><b>' + fcfa(l.total) + '</b></div>'; }).join("") : "") + '</div>';
  h += '<div class="carte"><h3>Ses dépenses</h3>' + (st.deps.length ? st.deps.map(function (d) { return ligneDepense(d, false); }).join("") : '<p class="gris">Aucune dépense sur cette période.</p>') + '</div>';
  if (st.recus.length || st.deps.length) h += '<button class="btn btn-clair btn-bloc" type="button" data-s="vendeur-archiver" data-id="' + esc(m.id) + '" data-n="' + (st.recus.length + st.deps.length) + '">Tout archiver pour cette période (' + (st.recus.length + st.deps.length) + ')</button>';
  h += repliable("Ses archives", blocArchives(v, m.id));
  return h;
}

/* ----- Packs vendus pendant la journée (saisis par vous au moment du comptage) ----- */
function blocPacksSoir(v, ctx) {
  var l = v.packsListe || [];
  if (!l.length) return "";
  return '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700;color:var(--brun-3)">Packs vendus aujourd\'hui (facultatif)</summary>' +
    '<p class="astuce">Avez-vous vendu des packs ? Notez combien : le site retire les pots correspondants des ventes du soir. Ce qui reste est compté à l\'unité.</p>' +
    l.map(function (p) { return '<div class="ligne-edit"><span>' + esc(p.nom) + '<small class="gris"> ' + p.pots + ' pots · ' + fcfa(p.prix) + '</small></span><input type="number" inputmode="numeric" min="0" data-pk="' + esc(ctx) + '" data-pkid="' + esc(p.id) + '" placeholder="0"></div>'; }).join("") +
    '<button class="btn btn-clair btn-petit btn-bloc" type="button" style="margin-top:8px" data-s="packs-calc" data-ctx="' + esc(ctx) + '">Voir le calcul</button><div id="pk-res-' + esc(ctx) + '" style="margin-top:8px"></div></details>';
}
function v0Compt(id) { return ((E.vue && E.vue.propositions) || []).filter(function (p) { return p.id === id; })[0]; }
function packsDe(ctx) {
  var out = []; document.querySelectorAll('[data-pk]').forEach(function (e) { if (e.getAttribute("data-pk") === ctx && Number(e.value) > 0) out.push({ id: e.getAttribute("data-pkid"), qte: Number(e.value) }); }); return out;
}
function restantsDe(ctx) {
  var out = [];
  if (ctx === "so") document.querySelectorAll("input.reste").forEach(function (e) { out.push({ produitId: e.getAttribute("data-pid"), restant: e.value }); });
  else document.querySelectorAll("[data-cl]").forEach(function (e) { if (e.getAttribute("data-cl") === ctx) out.push({ produitId: e.getAttribute("data-pid"), restant: e.value }); });
  return out;
}
function rendreApercuPacks(a) {
  var h = '<div class="formulaire"><b>' + a.venduTotal + ' pots vendus d\'après le comptage</b>';
  h += (a.packs || []).map(function (p) { return '<div class="rang"><span>' + p.qte + ' × ' + esc(p.nom) + '<small class="gris">' + p.lignes.map(function (x) { return x.qte + " " + esc(x.nom); }).join(", ") + (p.remise ? ' · remise ' + fcfa(p.remise) : '') + (p.supp ? ' · surplus ' + fcfa(p.supp) + ' hors caisse' : '') + '</small></span><b>' + fcfa(p.montant) + '</b></div>'; }).join("");
  h += '<div class="rang"><span>Reste vendu à l\'unité<small class="gris">' + (a.unites || []).map(function (x) { return x.qte + " " + esc(x.nom); }).join(", ") + '</small></span><b>' + a.unitesTotal + ' pot' + (a.unitesTotal > 1 ? 's' : '') + '</b></div></div>';
  return h;
}
/* ----- Ce soir (reste du jour) ----- */
function vSoir(v) {
  var s = E.soir;
  var h = '<div class="carte soir"><h3>Le reste du soir</h3><p class="astuce">Comptez ce qu\'il vous reste de chaque produit. Le logiciel calcule tout seul ce qui a été vendu, en tenant compte des commandes du site déjà livrées et des pertes notées. Laissez vide ce que vous ne comptez pas.</p>' +
    '<div class="grille2"><div><label for="so-date">Jour</label><input type="date" id="so-date" value="' + esc(E.soirDate) + '"></div>' +
    '<div><label for="so-pv">Point de vente (obligatoire)</label><select id="so-pv">' + optionsPoints(v, "— choisir le lieu —") + '</select></div></div>';
  if (!s || s.date !== E.soirDate) { h += '<p class="gris">Chargement…</p></div>'; chargerSoir(); return h; }
  var ligne = function (p) {
    var deja = s.deja[p.id], att = s.avant[p.id] || 0;
    return '<tr><td>' + esc(p.nom) + '</td><td class="n ' + (att < 0 ? "neg" : "") + '">' + att + '</td><td class="n"><input class="reste" type="number" inputmode="numeric" min="0" data-pid="' + esc(p.id) + '" value="' + (deja ? deja.restant : "") + '" placeholder="—"></td></tr>';
  };
  var utiles = s.produits.filter(function (p) { return (s.avant[p.id] || 0) !== 0 || s.deja[p.id]; }), autres = s.produits.filter(function (p) { return utiles.indexOf(p) < 0; });
  var entete = '<tr><th>Produit</th><th class="n">Attendu</th><th class="n">Reste</th></tr>';
  h += '<table style="margin-top:12px">' + entete + (utiles.length ? utiles.map(ligne).join("") : '<tr><td colspan="3" class="gris">Aucun stock attendu : notez d\'abord une production.</td></tr>') + '</table>';
  if (autres.length) h += '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600;color:var(--brun-3)">Autres produits (' + autres.length + ')</summary><table>' + entete + autres.map(ligne).join("") + '</table></details>';
  h += blocPacksSoir(v, "so");
  h += '<button class="btn btn-or btn-bloc" style="margin-top:14px" type="button" data-s="enregistrer-soir">Enregistrer le comptage</button>';
  var jour = (v.ventes || []).filter(function (x) { return x.date === E.soirDate; });
  if (jour.length && E.periode === "jour" || E.soirResume) {
    var tot = jour.reduce(function (a, x) { return a + x.montant; }, 0), q = jour.reduce(function (a, x) { return a + x.qte; }, 0);
    h += '<div class="msg msg-ok"><b>Ce jour-là :</b> ' + q + ' pièces vendues, ' + fcfa(tot) + '.</div>';
  }
  return h + '</div>';
}
function chargerSoir() {
  appel("stock_avant", { date: E.soirDate }).then(function (d) { E.soir = d; rendre(); }).catch(function (e) { if (!e.silencieux) A.toast(e.message, "err"); });
}

/* ----- Ventes + pertes ----- */
function vVentes(v, mode) {
  var h = mode === "vente" ? selPeriode() : "";
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:6px">' + (mode === "vente" ? '<button class="btn btn-or" type="button" data-s="ouvrir" data-v="vente">+ Vente</button>' : '<button class="btn btn-or" type="button" data-s="ouvrir" data-v="perte">+ Perte / offert</button>') + '</div>';
  if (mode === "vente" && E.ouvert === "vente") {
    h += '<div class="formulaire"><h3>Nouvelle vente</h3><label for="fv-p">Produit</label><select id="fv-p">' + optionsProduits(v) + '</select>' +
      '<div class="grille2"><div><label for="fv-q">Quantité</label><input type="number" id="fv-q" inputmode="numeric" min="1" value="1"></div><div><label for="fv-d">Jour</label><input type="date" id="fv-d" value="' + jourJ(0) + '"></div></div>' +
      '<label for="fv-pv">Point de vente (obligatoire)</label><select id="fv-pv">' + optionsPoints(v, "— choisir le lieu —") + '</select>' +
      '<div class="grille2"><div><label for="fv-px">Prix unitaire (vide = prix du site)</label><input type="number" id="fv-px" inputmode="numeric" min="0"></div><div><label for="fv-r">Remise totale (F)</label><input type="number" id="fv-r" inputmode="numeric" min="0" value="0"></div></div>' +
      '<div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-or" type="button" data-s="enregistrer-vente">Enregistrer</button><button class="btn btn-clair" type="button" data-s="fermer">Annuler</button></div></div>';
  }
  if (mode === "perte" && E.ouvert === "perte") {
    h += '<div class="formulaire"><h3>Perte, offert ou dégustation</h3><label for="fp-p">Produit</label><select id="fp-p">' + optionsProduits(v) + '</select>' +
      '<div class="grille2"><div><label for="fp-q">Quantité</label><input type="number" id="fp-q" inputmode="numeric" min="1" value="1"></div><div><label for="fp-d">Jour</label><input type="date" id="fp-d" value="' + jourJ(0) + '"></div></div>' +
      '<label for="fp-t">Sorte</label><select id="fp-t">' + Object.keys(v.typesPerte).map(function (k) { return '<option value="' + k + '">' + esc(v.typesPerte[k]) + '</option>'; }).join("") + '</select>' +
      '<p class="astuce">Ce n\'est pas de l\'argent encaissé : le logiciel le compte au prix de revient.</p>' +
      '<div style="display:flex;gap:10px;margin-top:6px"><button class="btn btn-or" type="button" data-s="enregistrer-perte">Enregistrer</button><button class="btn btn-clair" type="button" data-s="fermer">Annuler</button></div></div>';
  }
  var src = { site: ["Site", "badge-vert"], manuel: ["Noté", "badge-bleu"], comptage: ["Reste du soir", "badge-or"] };
  if (mode === "vente") h += '<div class="carte"><h3>Ventes</h3>' + (v.ventes.length ? v.ventes.map(function (x) {
    var s = src[x.source];
    return '<div class="rang"><div class="g"><b>' + esc(x.nom) + '</b> × ' + x.qte + '<small>' + esc(dateFr(x.date)) + ' · ' + esc(x.canal) + (x.vendeur ? ' · ' + esc(x.vendeur) + ' · ' + esc(x.paiement) : '') + ' <span class="badge ' + s[1] + '">' + s[0] + '</span></small></div><div style="text-align:right"><b>' + fcfa(x.montant) + '</b>' + (x.recu ? '<br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer-recu" data-id="' + esc(x.recu) + '">Supprimer le reçu</button>' : x.source === "manuel" ? '<br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="vente" data-id="' + esc(x.ref) + '">Supprimer</button>' : x.source === "comptage" ? '<br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="comptage" data-id="' + esc(x.ref) + '">Annuler ce comptage</button>' : "") + '</div></div>';
  }).join("") : '<p class="gris">Aucune vente sur cette période.</p>') + '</div>';
  if (mode === "perte" && v.pertes.length) h += '<div class="carte"><h3>Pertes, offerts, dégustations</h3>' + v.pertes.map(function (x) {
    return '<div class="rang"><div class="g"><b>' + esc(x.nom) + '</b> × ' + x.qte + '<small>' + esc(dateFr(x.date)) + ' · ' + esc(v.typesPerte[x.type] || x.type) + '</small></div><div style="text-align:right"><b>' + fcfa(x.cout) + '</b><br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="perte" data-id="' + esc(x.ref) + '">Supprimer</button></div></div>';
  }).join("") + '</div>';
  return h;
}

/* ----- Stock + conseils de production ----- */
function vStock(v) {
  var h = '<div class="carte"><h3>Stock en ce moment</h3><p class="astuce">Production − ventes − pertes, recalé à chaque « reste du soir ».</p><table><tr><th>Produit</th><th class="n">Stock</th><th class="n">Valeur</th></tr>' +
    v.stock.filter(function (s) { return s.produit || s.vendu || s.theorique; }).map(function (s) {
      return '<tr><td>' + esc(s.nom) + '<br><small class="gris">' + (s.dernierComptage ? "compté le " + esc(dateFr(s.dernierComptage.date)) : "jamais compté") + '</small></td><td class="n ' + (s.theorique < 0 ? "neg" : "") + '"><b>' + s.theorique + '</b></td><td class="n">' + fcfa(s.valeur) + '</td></tr>';
    }).join("") + '</table></div>';
  if (v.ajustements.length) h += repliable("Surplus constatés au comptage", '<p class="astuce">Vous aviez plus que prévu (production oubliée ?).</p><button class="btn btn-or btn-petit" type="button" data-s="vers" data-v="ecarts" style="margin-bottom:8px">Voir et corriger</button>' + v.ajustements.map(function (a) { return '<div class="rang"><span>' + esc(dateFr(a.date)) + ' · ' + esc(a.nom) + '</span><b>+' + a.qte + '</b></div>'; }).join(""));
  return h;
}
function vStockOnglet(v) {
  return carteProduire(v.analyse) + vStock(v) + repliable("Rentabilité par produit", carteRenta(v.analyse));
}

/* ----- Analyse : marge automatique, quoi produire, seuil de rentabilité, objectifs ----- */
function barre(pct, couleur) { return '<div style="height:12px;border-radius:7px;background:#eee6d2;overflow:hidden;margin:6px 0"><div style="height:100%;width:' + Math.max(2, Math.min(100, pct)) + '%;background:' + (couleur || "linear-gradient(90deg,#1f5a2e,#c9982b)") + '"></div></div>'; }
var ALERTES_PRODUIT = { perte: ["Vendu à perte", "#fde8e4", "#9b2c1d"], faible: ["Marge faible", "#fff3d6", "#8a5a00"], "cout-hausse": ["Coût en hausse", "#fff3d6", "#8a5a00"], "sans-cout": ["Coût inconnu", "#eee", "#555"] };
function carteProduire(a) {
  var prod = a.produits.filter(function (p) { return p.moyenne > 0 || p.aProduire > 0; });
  var h = '<div class="carte"><h3>À produire demain</h3><p class="astuce">Calculé avec vos ventes des 7 derniers jours (+15 % de sécurité) moins ce qu\'il reste en stock.</p>';
  h += prod.length ? prod.map(function (p) { return '<div class="rang"><div class="g"><b>' + esc(p.nom) + '</b><small>vend ~' + p.moyenne + ' par jour · en stock : ' + Math.max(0, p.theorique) + (p.joursStock != null ? " (" + p.joursStock + " j)" : "") + (p.confiance === "faible" ? " · peu de données" : "") + '</small></div><div style="text-align:right"><b class="' + (p.aProduire > 0 ? "" : "pos") + '">' + (p.aProduire > 0 ? "Produire " + p.aProduire : "Stock suffisant") + '</b></div></div>'; }).join("") : '<p class="gris">Pas encore assez de ventes pour conseiller.</p>';
  return h + '</div>';
}
function carteRenta(a) {
  var h = '<p class="astuce">Marge = prix de vente − coût de revient (moyenne de vos productions). Les 30 derniers jours.</p>';
  h += a.produits.length ? a.produits.map(function (p) {
    var al = ALERTES_PRODUIT[p.alerte];
    return '<div class="rang" style="align-items:flex-start"><div class="g"><b>' + esc(p.nom) + '</b><small>Prix ' + fcfa(p.prix) + ' · coût ' + (p.coutU > 0 ? fcfa(p.coutU) : "inconnu") + (p.alerte === "cout-hausse" ? " (dernier lot : " + fcfa(p.coutDernier) + ")" : "") + '<br>Vendu : ' + p.vendu30 + ' · marge gagnée : ' + fcfa(p.marge30) + '</small>' + (al ? '<span class="badge" style="background:' + al[1] + ';color:' + al[2] + ';margin-top:4px;display:inline-block">' + al[0] + '</span>' : "") + '</div><div style="text-align:right"><b class="' + (p.margeU > 0 ? "pos" : "neg") + '">' + (p.coutU > 0 ? signe(p.margeU) : "—") + '</b><br><small>' + (p.coutU > 0 ? p.margePct + " % par pot" : "notez une production") + '</small></div></div>';
  }).join("") : '<p class="gris">Aucun produit pour le moment.</p>';
  return h;
}
function vObjectifs(v) {
  var a = v.analyse, o = a.objectifs, sz = a.seuil;
  var h = '<div class="carte"><h3>Objectifs</h3>';
  if (o.jour > 0) h += '<div class="rang"><span>Aujourd\'hui</span><b>' + fcfa(o.caJour) + ' / ' + fcfa(o.jour) + '</b></div>' + barre(o.caJour / o.jour * 100) + '<small class="gris">' + (o.caJour >= o.jour ? "Objectif du jour atteint 🎉" : "Il reste " + fcfa(o.jour - o.caJour)) + '</small>';
  if (o.mois > 0) h += '<div class="rang" style="margin-top:8px"><span>Ce mois</span><b>' + fcfa(o.caMois) + ' / ' + fcfa(o.mois) + '</b></div>' + barre(o.caMois / o.mois * 100) + '<small class="gris">' + (sz.projection ? "À ce rythme : " + fcfa(sz.projection) + " à la fin du mois" : "") + '</small>';
  if (!(o.jour > 0) && !(o.mois > 0)) h += '<p class="gris">Fixez un objectif du jour et du mois dans Plus › Réglages.</p>';
  h += '</div>';
  h += '<div class="carte"><h3>Seuil de rentabilité du mois</h3>';
  if (sz.caSeuil) h += '<p class="astuce">Vos dépenses du mois (' + fcfa(sz.charges) + ') sont payées quand vous vendez pour <b>' + fcfa(sz.caSeuil) + '</b> (marge de ' + sz.margePct + ' %).</p>' + barre(sz.caMois / sz.caSeuil * 100, sz.atteint ? "linear-gradient(90deg,#1f5a2e,#3a9a52)" : "") + '<div class="rang"><span>Vendu ce mois</span><b>' + fcfa(sz.caMois) + '</b></div><p style="margin:6px 0 0;font-weight:600;color:' + (sz.atteint ? "#1f5a2e" : "#8a5a00") + '">' + (sz.atteint ? "Seuil dépassé : tout ce que vous vendez en plus est du bénéfice." : "Il reste " + fcfa(sz.caSeuil - sz.caMois) + " à vendre pour couvrir vos dépenses.") + '</p>';
  else h += '<p class="gris">Pas encore assez de ventes avec un coût de revient pour calculer le seuil.</p>';
  return h + '</div>';
}

/* ----- Plus : les outils rangés ----- */
function vPlus(v) {
  if (!E.plus) {
    var M = [["ecarts", "Écarts de stock", "Pots comptés en plus que prévu : comprendre et corriger"], ["commandes", "Commandé · livré · payé", "Où en sont les commandes du site, argent à récupérer"], ["prospects", "Prospection (boutiques, entreprises…)", "Clients à convaincre, rappels, d'où viennent les commandes"], ["pub", "Liens de publicité", "Liens à copier, quelle pub rapporte, alerte si trop chère"], ["simulateur", "Objectif 5 000 000 F", "Combien vendre chaque jour pour y arriver (calcul, pas promesse)"], ["patron", "Accès patron (lecture seule)", "Un lien pour que le patron voie les chiffres, sans rien modifier"], ["avis", "Avis clients", "Valider ou masquer les avis avant qu'ils s'affichent sur le site"], ["stats", "Statistiques du site", "Visiteurs, paniers, commandes : où perdez-vous des clients ?"], ["relances", "Clients et offres", "Fidèles, nouveaux, clients à relancer, avec message et offre prêts"], ["cloture", "Clôture de la journée", "Compter la caisse du soir, voir s'il manque de l'argent"], ["objectifs", "Objectifs et seuil de rentabilité", "Où j'en suis ce jour et ce mois"], ["envoi", "Envoyer et exporter", "Rapport WhatsApp, Excel, Google Sheets, Drive"], ["journal", "Journal des modifications", "Qui a changé quoi, et quand"], ["params", "Réglages du suivi", "Caisse de départ, charges fixes, coûts, points de vente"]];
    return '<div class="carte"><h3>Plus</h3>' + M.map(function (m) { return '<button class="menu-plus" type="button" data-s="vers" data-v="' + m[0] + '"><span><b>' + m[1] + '</b><small>' + m[2] + '</small></span><span>›</span></button>'; }).join("") + '</div>';
  }
  var corps = { ecarts: vEcarts, commandes: vCommandes, pub: vPub, prospects: vProspects, simulateur: vSimulateur, patron: vPatron, relances: vRelances, avis: vAvis, stats: vStats, cloture: vCloture, objectifs: vObjectifs, envoi: vEnvoi, journal: vJournal, params: vParams }[E.plus](v);
  return retour("Plus", "vers", "") + corps;
}

function vAvis() {
  var d = chargerCom("avis", "avis_liste"), h = '<div class="carte"><h3>Avis clients</h3><p class="astuce">Un avis ne s\'affiche sur le site qu\'après votre validation.</p>';
  if (!d) return h + '<p class="gris">Chargement…</p></div>';
  var l = d.avis || [];
  if (!l.length) return h + '<p class="gris">Aucun avis pour le moment. Les clients peuvent en laisser depuis l\'accueil du site et depuis « Ma commande ».</p></div>';
  var nb = l.filter(function (a) { return a.statut === "attente"; }).length;
  h += (nb ? '<div class="alerte rouge"><b>' + nb + ' avis à valider</b></div>' : '');
  return h + l.map(function (a) {
    var et = a.statut === "publie" ? "Affiché" : a.statut === "masque" ? "Masqué" : "À valider";
    return '<div class="rang" style="display:block"><b>' + esc(a.nom) + '</b>' + (a.quartier ? ' · ' + esc(a.quartier) : '') + ' · ' + "★".repeat(a.note) + "☆".repeat(5 - a.note) + ' <small>(' + et + ' · ' + esc(dateFr(String(a.date || "").slice(0, 10))) + ')</small><p style="margin:4px 0">' + esc(a.texte) + '</p><div style="display:flex;gap:6px;flex-wrap:wrap">' +
      (a.statut !== "publie" ? '<button class="btn btn-vert btn-petit" type="button" data-s="avis-st" data-id="' + esc(a.id) + '" data-v="publie">Afficher</button>' : '') +
      (a.statut !== "masque" ? '<button class="btn btn-clair btn-petit" type="button" data-s="avis-st" data-id="' + esc(a.id) + '" data-v="masque">Masquer</button>' : '') +
      '<button class="btn btn-clair btn-petit" type="button" data-s="avis-sup" data-id="' + esc(a.id) + '">Supprimer</button></div></div>';
  }).join("") + '</div>';
}
function vStats() {
  var d = chargerCom("stats", "stats_site"), h = '<div class="carte"><h3>Statistiques du site</h3><p class="astuce">Compté à chaque visite du site par un client. Le nombre de commandes vient des commandes envoyées depuis le site.</p>';
  if (!d) return h + '<p class="gris">Chargement…</p></div>';
  var st = d.stats || {}, jours = Object.keys(st).sort().reverse();
  if (!jours.length) return h + '<p class="gris">Pas encore de données. Elles se remplissent quand des clients visitent le site (après la mise à jour).</p></div>';
  function somme(n) { var t = { visite: 0, carte_vue: 0, ajout_panier: 0, panier_ouvert: 0, commande_envoyee: 0 }; jours.slice(0, n).forEach(function (j) { Object.keys(t).forEach(function (k) { t[k] += (st[j] || {})[k] || 0; }); }); return t; }
  function bloc(titre, t) {
    var pct = function (a, b) { return b ? Math.round(a / b * 100) + " %" : "—"; };
    return '<h4 style="margin:12px 0 6px">' + titre + '</h4><table style="width:100%;border-collapse:collapse">' +
      [["Visites du site", t.visite, ""], ["Ont regardé les produits", t.carte_vue, pct(t.carte_vue, t.visite)], ["Ont ajouté au panier", t.ajout_panier, pct(t.ajout_panier, t.visite)], ["Ont ouvert le panier", t.panier_ouvert, pct(t.panier_ouvert, t.visite)], ["Commandes envoyées", t.commande_envoyee, pct(t.commande_envoyee, t.visite)]].map(function (r) { return '<tr><td style="padding:5px 0;border-bottom:1px solid #eee">' + r[0] + '</td><td style="text-align:right;border-bottom:1px solid #eee"><b>' + r[1] + '</b></td><td style="text-align:right;border-bottom:1px solid #eee;color:#888">' + r[2] + '</td></tr>'; }).join("") + '</table>';
  }
  h += bloc("Les 7 derniers jours", somme(7)) + bloc("Les 30 derniers jours", somme(30));
  h += '<h4 style="margin:12px 0 6px">Jour par jour (visites → commandes)</h4>' + jours.slice(0, 10).map(function (j) { var x = st[j] || {}; return '<div class="rang"><span>' + esc(dateFr(j)) + '</span><span>' + (x.visite || 0) + ' visites · ' + (x.ajout_panier || 0) + ' paniers · <b>' + (x.commande_envoyee || 0) + ' commandes</b></span></div>'; }).join("");
  var t7 = somme(7);
  var t30 = somme(30), moy7 = t7.visite / Math.min(7, jours.length), nAnc = Math.max(0, Math.min(30, jours.length) - 7), moyAnc = nAnc ? (t30.visite - t7.visite) / nAnc : 0;
  var conseil = (nAnc >= 5 && moyAnc >= 20 && moy7 < moyAnc * 0.6) ? "Les visites ont baissé : environ " + Math.round(moy7) + " par jour ces 7 derniers jours, contre " + Math.round(moyAnc) + " avant. Le site transforme pareil, ce sont les visiteurs qui manquent : relancez le lien (statuts, publicité, message d'accueil WhatsApp, anciens liens à mettre à jour)." : (t7.visite < 20 ? "Très peu de visites : le problème vient du trafic. Publiez un statut WhatsApp avec le lien, et envoyez le message aux clients endormis." : (t7.carte_vue < t7.visite * 0.35 ? "Peu de visiteurs regardent les produits (" + Math.round(t7.carte_vue / t7.visite * 100) + " %) : mettez des packs vedettes avec leur prix sur l'accueil." : (t7.ajout_panier < t7.visite * 0.1 ? "Les visiteurs regardent mais n'ajoutent pas au panier : vérifiez que les parfums sont disponibles et que les prix sont clairs." : (t7.commande_envoyee < t7.panier_ouvert * 0.4 ? "Des paniers ouverts mais peu de commandes : le formulaire ou la livraison fait peut-être fuir les clients. Essayez un code promo ou la livraison offerte." : "Le parcours semble sain : continuez à faire venir du monde."))));
  return h + '<div class="alerte" style="margin-top:12px"><b>Ce que ça veut dire :</b> ' + conseil + '</div></div>';
}
function vParrains() {
  var d = chargerCom("parrains", "parrains"), c = cfg(), remise = parseInt(c.parrainRemise, 10) || 0;
  var h = '<h4 style="margin:18px 0 4px">Parrainage</h4><p class="astuce">' + (remise ? 'Chaque client reçoit un code ami (affiché dans « Ma commande »). Un nouveau client qui l\'utilise a ' + fcfa(remise) + ' de remise ; celui qui l\'a invité gagne : <b>' + esc(c.parrainRecompense || "1 pot offert") + '</b> à chaque ami dont la commande est livrée.' : 'Parrainage arrêté (remise à 0 dans Site, Réglages).') + '</p>';
  if (!d) return h + '<p class="gris">Chargement…</p>';
  var l = d.parrains || []; if (!l.length) return h + '<p class="gris">Aucun parrainage pour le moment.</p>';
  return h + l.map(function (o) {
    var reste = o.amis - o.donnes;
    return '<div class="rang"><div class="g"><b>' + esc(o.nom || "+226 " + o.tel) + '</b><small>' + o.amis + ' ami' + (o.amis > 1 ? 's' : '') + ' livré' + (o.amis > 1 ? 's' : '') + ' · ' + o.donnes + ' récompense' + (o.donnes > 1 ? 's' : '') + ' donnée' + (o.donnes > 1 ? 's' : '') + '</small></div>' + (reste > 0 ? '<button class="btn btn-vert btn-petit" type="button" data-s="parrain-donne" data-tel="' + esc(o.tel) + '">Donné (' + reste + ')</button>' : '<span class="gris">à jour</span>') + '</div>';
  }).join("");
}
/* ----- Clients et offres : groupes automatiques, messages prêts, code promo à joindre ----- */
var offreCode = "", groupesCl = [];
function clientsDe() {
  var cm = (A && A.commandes ? A.commandes() : []), m = {};
  cm.forEach(function (c) {
    if (!c || c.statutLivraison === "annulee" || c.archive) return;
    var tel = String(c.telClient || "").replace(/\D/g, ""); if (tel.length < 8) return;
    if (tel.length === 8) tel = "226" + tel;
    var o = (m[tel] = m[tel] || { tel: tel, nom: "", n: 0, livrees: 0, total: 0, dernier: "", art: {} });
    if (c.nomClient && c.nomClient !== "Non renseigné") o.nom = c.nomClient;
    o.n++; if (c.statutLivraison === "livree") o.livrees++;
    o.total += Number(c.montantApresRemise != null ? c.montantApresRemise : c.montantTotal) || 0;
    var d = String(c.date || "").slice(0, 10); if (d > o.dernier) o.dernier = d;
    (c.articles || []).forEach(function (a) { o.art[a.nom] = (o.art[a.nom] || 0) + (Number(a.qte) || 1); });
  });
  return Object.keys(m).map(function (k) { var o = m[k]; var fav = Object.keys(o.art).sort(function (a, b) { return o.art[b] - o.art[a]; })[0] || ""; o.fav = fav; return o; });
}
function joursDepuis(d) { return d ? Math.floor((Date.now() - Date.parse(d + "T00:00:00Z")) / 86400000) : 999; }
function offresActives() {
  var cm = (A && A.commandes ? A.commandes() : []), auj = new Date().toISOString().slice(0, 10);
  return (A && A.partenaires ? A.partenaires() : []).filter(function (p) {
    if (!p || !p.code || !p.actif || p.archive || !(Number(p.remiseValeur) > 0)) return false;
    if (p.dateFin && auj > String(p.dateFin).slice(0, 10)) return false;
    if (Number(p.maxUtilisations) > 0 && cm.filter(function (c) { return c && String(c.code || "").toUpperCase() === String(p.code).toUpperCase() && c.statutLivraison !== "annulee"; }).length >= Number(p.maxUtilisations)) return false;
    return true;
  });
}
function texteOffre(p) { return p.remiseType === "fixe" ? "−" + fcfa(p.remiseValeur) : "−" + p.remiseValeur + " %"; }
function messageClient(o, type, dem) {
  var pren = (o.nom || "").split(" ")[0] || "", sal = pren ? "Bonjour " + pren + " 😊 " : "Bonjour 😊 ";
  var fav = (o.fav || "").replace(/^Crème glacée /, "").replace(/^Pack /, "pack ");
  var cfg0 = cfg(), seuil = parseInt(cfg0.fideliteSeuil == null ? 5 : cfg0.fideliteSeuil, 10) || 0, rec = cfg0.fideliteRecompense || "1 pot offert";
  var of = offreCode ? offresActives().filter(function (p) { return p.code === offreCode; })[0] : null;
  var offre = of ? " Avec le code *" + of.code + "* vous avez " + texteOffre(of) + " sur votre commande." : "";
  var site = " Commandez en 2 minutes : " + location.origin;
  if (type === "fidele" || type === "fidele-perdu") {
    var reste = seuil ? seuil - (o.livrees % seuil) : 0, prog = seuil && reste < seuil ? " Plus que " + reste + " commande" + (reste > 1 ? "s" : "") + " avant votre récompense (" + rec + ") 🎁." : "";
    return sal + (type === "fidele-perdu" ? "Vous nous manquez chez Noogó 🍦 Vos glaces " + (fav ? "(" + fav + ") " : "") + "vous attendent." : "Merci d'être un(e) client(e) aussi fidèle chez Noogó 🍦") + prog + offre + site;
  }
  if (type === "nouveau") return sal + "Merci d'avoir goûté Noogó 🍦 Vos glaces " + (fav ? "(" + fav + ") " : "") + "vous ont plu ? Nos packs sont plus avantageux, et chaque 5 pots livrés vous rapprochent d'une récompense 🎁." + offre + site;
  return sal + "C'est Noogó 🍦 Ça fait un moment ! Vos glaces " + (fav ? "(" + fav + ") " : "") + "sont de nouveau prêtes, 100 % naturelles, livrées à Karpala." + offre + site;
}
function groupesClients(l) {
  var f = function (fn) { return l.filter(fn).sort(function (a, b) { return a.dernier < b.dernier ? 1 : -1; }); };
  return [
    { titre: "Fidèles à ne pas perdre (3 commandes ou plus, absents depuis 14 jours)", type: "fidele-perdu", l: f(function (o) { return o.n >= 3 && joursDepuis(o.dernier) > 14; }) },
    { titre: "Fidèles actifs (3 commandes ou plus)", type: "fidele", l: f(function (o) { return o.n >= 3 && joursDepuis(o.dernier) <= 14; }) },
    { titre: "Nouveaux (1 ou 2 commandes, derniers 7 jours) : à remercier", type: "nouveau", l: f(function (o) { return o.n < 3 && joursDepuis(o.dernier) <= 7; }) },
    { titre: "À relancer (8 à 29 jours sans commande)", type: "relance", l: f(function (o) { return o.n < 3 && joursDepuis(o.dernier) > 7 && joursDepuis(o.dernier) < 30; }) },
    { titre: "Endormis (30 jours ou plus sans commande)", type: "relance", l: f(function (o) { return o.n < 3 && joursDepuis(o.dernier) >= 30; }) }
  ];
}
function vRelances() {
  var l = clientsDe();
  var h = '<div class="carte"><h3>Clients et offres</h3><p class="astuce">Tous ceux qui ont commandé sur le site, classés automatiquement. Choisissez une offre, puis envoyez le message : un client à la fois (bouton WhatsApp), ou copiez le message pour une liste de diffusion WhatsApp. Ne relancez pas la même personne plus d\'une fois par semaine.</p>';
  if (!l.length) return h + '<p class="gris">Pas encore de client avec un numéro. Les numéros viennent des commandes du site.</p></div>';
  var fid = l.filter(function (o) { return o.n >= 3; }).length, retour = l.filter(function (o) { return o.n >= 2; }).length, dort = l.filter(function (o) { return joursDepuis(o.dernier) >= 30; }).length;
  h += '<div class="grille2"><div class="rang"><span>Clients</span><b>' + l.length + '</b></div><div class="rang"><span>Fidèles (3+)</span><b>' + fid + '</b></div><div class="rang"><span>Sont revenus</span><b>' + Math.round(retour / l.length * 100) + ' %</b></div><div class="rang"><span>Endormis (30 j+)</span><b>' + dort + '</b></div></div>';
  var offres = offresActives();
  h += '<h4 style="margin:14px 0 6px">Offre à joindre au message</h4><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-petit ' + (offreCode ? 'btn-clair' : 'btn-vert') + '" type="button" data-s="offre" data-v="">Aucune offre</button>' + offres.map(function (p) { return '<button class="btn btn-petit ' + (offreCode === p.code ? 'btn-vert' : 'btn-clair') + '" type="button" data-s="offre" data-v="' + esc(p.code) + '">' + esc(p.code) + ' (' + esc(texteOffre(p)) + ')</button>'; }).join("") + '</div>' +
    (offres.length ? '' : '<p class="astuce">Aucun code promo actif. Créez-en un dans l\'onglet Partenaires (remise client, sans commission), puis revenez ici.</p>');
  groupesCl = groupesClients(l);
  groupesCl.forEach(function (g, i) {
    if (!g.l.length) return;
    h += '<h4 style="margin:16px 0 4px">' + esc(g.titre) + ' · ' + g.l.length + '</h4><div class="grille2" style="margin-bottom:6px"><button class="btn btn-clair btn-petit" type="button" data-s="cl-copier" data-v="msg" data-g="' + i + '">Copier le message</button><button class="btn btn-clair btn-petit" type="button" data-s="cl-copier" data-v="tels" data-g="' + i + '">Copier les numéros</button></div>' +
      g.l.slice(0, 30).map(function (o) {
        return '<div class="rang"><div class="g"><b>' + esc(o.nom || "Client") + '</b><small>' + o.n + ' commande' + (o.n > 1 ? 's' : '') + ' · ' + fcfa(o.total) + ' · dernière le ' + esc(dateFr(o.dernier)) + (o.fav ? ' · aime : ' + esc(o.fav.replace(/^Crème glacée /, "")) : "") + '</small></div><a class="btn btn-vert btn-petit" target="_blank" rel="noopener" href="https://wa.me/' + esc(o.tel) + '?text=' + encodeURIComponent(messageClient(o, g.type)) + '">WhatsApp</a></div>';
      }).join("");
  });
  return h + vParrains() + '</div>';
}
/* ----- Accès patron : un lien secret, lecture seule ----- */
function lienPatron(v) { return v.patron && v.patron.cle ? location.origin + "/patron.html?k=" + v.patron.cle : ""; }
function vPatron(v) {
  var p = v.patron, lien = lienPatron(v);
  var h = '<div class="carte"><h3>Accès patron</h3><p class="astuce">Le patron ouvre un lien sur son téléphone et voit les chiffres (ventes, résultat, caisse, stock, argent à récupérer, manques). <b>Il ne peut rien modifier</b> et ne voit ni les codes ni les liens de l\'équipe. Le lien se met à jour tout seul.</p>';
  if (!p || !p.cle) h += '<button class="btn btn-or btn-bloc" type="button" data-s="patron-creer">Créer le lien du patron</button>';
  else {
    h += '<div class="rang"><span>État</span><b class="' + (p.actif ? "pos" : "neg") + '">' + (p.actif ? "Actif" : "Désactivé") + '</b></div>';
    if (p.actif) h += '<input type="text" readonly value="' + esc(lien) + '" onclick="this.select()"><div class="grille2" style="margin-top:8px"><button class="btn btn-vert btn-petit" type="button" data-s="patron-wa">Envoyer par WhatsApp</button><button class="btn btn-brun btn-petit" type="button" data-s="patron-copier">Copier le lien</button></div>' +
      '<div class="grille2" style="margin-top:8px"><button class="btn btn-clair btn-petit" type="button" data-s="patron-off">Désactiver</button><button class="btn btn-clair btn-petit" type="button" data-s="patron-creer">Nouveau lien</button></div><p class="astuce">« Nouveau lien » : l\'ancien lien ne marchera plus (si quelqu\'un d\'autre l\'a eu).</p>';
    else h += '<button class="btn btn-or btn-bloc" type="button" data-s="patron-on">Réactiver</button>';
  }
  return h + '</div>';
}
function carteSauv() { return E.sauv ? '<div class="carte" style="border:2px solid #c8962a"><b>Sauvegarde prête</b> (' + Math.round(E.sauv.txt.length / 1024) + ' Ko)<p class="astuce">Choisissez comment la garder. Ne l\'envoyez à personne d\'autre que vous : elle contient les codes de l\'équipe.</p><button class="btn btn-vert btn-bloc" type="button" data-s="sauv-partager">📤 Partager / envoyer vers Drive</button><button class="btn btn-brun btn-bloc" type="button" style="margin-top:8px" data-s="sauv-telecharger">⬇️ Télécharger sur le téléphone</button><button class="btn btn-clair btn-bloc" type="button" style="margin-top:8px" data-s="sauv-copier">📋 Copier le texte</button><button class="btn btn-clair btn-petit" type="button" style="margin-top:8px" data-s="sauv-fin">Fermer</button></div>' : ''; }
function vEnvoi(v) {
  return '<div class="carte"><h3>Envoyer et exporter</h3><p class="astuce">Ces boutons ouvrent le menu d\'envoi de votre téléphone : choisissez WhatsApp, Google Drive, Gmail, Sheets… Sur ordinateur, le fichier se télécharge. Les chiffres suivent la période choisie dans le Résumé (' + esc(nomPeriode()) + ').</p>' +
    carteSauv() +
    '<button class="btn btn-or btn-bloc" type="button" data-s="sauvegarder">Sauvegarde complète (à garder en sécurité)</button>' +
    '<p class="astuce" style="margin:4px 0 10px">Une copie de tout : ventes, dépenses, stock, caisse, clients, commandes. Faites-la une fois par semaine et gardez le fichier sur Drive. Ne l\'envoyez à personne : il contient les codes de l\'équipe.</p>' +
    '<button class="btn btn-vert btn-bloc" type="button" data-s="rapport-wa">Résumé détaillé sur WhatsApp</button>' +
    '<button class="btn btn-brun btn-bloc" type="button" style="margin-top:8px" data-s="rapport-pdf">Rapport PDF (propre, à garder)</button>' +
    '<button class="btn btn-brun btn-bloc" type="button" style="margin-top:8px" data-s="rapport-complet">Rapport complet (document avec chaque vente et dépense)</button>' +
    '<button class="btn btn-or btn-bloc" type="button" style="margin-top:8px" data-s="classeur">Classeur Excel / Google Sheets (tout en un)</button>' +
    '<p class="astuce" style="margin-top:8px">Le classeur contient 7 feuilles : Ventes, Dépenses, Productions, Pertes, Stock, Rentabilité, Clôtures.</p>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-clair btn-petit" type="button" data-s="export" data-v="ventes">Ventes (CSV)</button><button class="btn btn-clair btn-petit" type="button" data-s="export" data-v="depenses">Dépenses (CSV)</button><button class="btn btn-clair btn-petit" type="button" data-s="export" data-v="stock">Stock (CSV)</button></div></div>';
}

/* ----- Clôture de journée : rapport + écart de caisse ----- */
function vCloture(v) {
  var j = v.journee, jr = j.date, cl = (v.clotures || []).filter(function (c) { return c.date === jr; })[0];
  var h = '<div class="carte"><h3>Clôture de la journée</h3><p class="astuce">À faire chaque soir : comptez l\'argent en espèces dans la caisse, écrivez le montant, et le logiciel vous dit s\'il manque ou s\'il y a trop.</p>' +
    '<label for="cl-d">Jour</label><input type="date" id="cl-d" value="' + esc(jr) + '"></div>';
  h += '<div class="carte"><h3>Rapport du ' + esc(dateFr(jr)) + '</h3><div class="grille2" style="margin-bottom:8px"><div class="kpi"><small>Ventes</small><b>' + fcfa(j.ca) + '</b><small>' + j.qte + ' articles' + (j.nbRecus ? " · " + j.nbRecus + " reçus" : "") + '</small></div><div class="kpi"><small>Dépenses</small><b>' + fcfa(j.depenses) + '</b></div></div>';
  h += j.parPaiement.length ? '<h4 style="margin:10px 0 4px">Par mode de paiement</h4>' + j.parPaiement.map(function (x) { return '<div class="rang"><span>' + esc(x.nom) + '</span><b>' + fcfa(x.total) + '</b></div>'; }).join("") : '<p class="gris">Aucune vente ce jour-là.</p>';
  if (j.parVendeur.length) h += '<h4 style="margin:10px 0 4px">Par vendeur</h4>' + j.parVendeur.map(function (x) { return '<div class="rang"><span>' + esc(x.nom) + '</span><b>' + fcfa(x.total) + '</b></div>'; }).join("");
  h += '</div>';
  h += '<div class="carte"><h3>Espèces attendues : ' + fcfa(j.especesAttendues) + ' + fond de caisse</h3><p class="astuce">Ventes en espèces (et ventes sans mode précisé) ' + fcfa(j.encaissEspeces) + (j.apportsEspeces ? " + apports " + fcfa(j.apportsEspeces) : "") + " − dépenses payées en espèces " + fcfa(j.sortiesEspeces) + '.</p>' +
    '<label for="cl-f">Fond de caisse du matin (F) — l\'argent déjà dans la caisse avant de commencer</label><input type="number" id="cl-f" inputmode="numeric" min="0" value="' + (cl ? cl.fond || 0 : ((v.clotures || [])[0] ? (v.clotures[0].fond || 0) : 0)) + '">' +
    '<label for="cl-c">Espèces comptées dans la caisse (F)</label><input type="number" id="cl-c" inputmode="numeric" min="0" value="' + (cl ? cl.compte : "") + '" placeholder="Ex : ' + j.especesAttendues + '">' +
    '<label for="cl-n">Remarque (facultatif)</label><input type="text" id="cl-n" maxlength="200" value="' + esc(cl ? cl.note || "" : "") + '" placeholder="Ex : 500 F rendus à un client">' +
    '<button class="btn btn-or btn-bloc" type="button" style="margin-top:10px" data-s="cloturer">' + (cl ? "Refaire la clôture" : "Clôturer la journée") + '</button>';
  if (cl) h += '<div class="alerte ' + (cl.ecart === 0 ? "vert" : "") + '" style="margin-top:10px"><b>' + (cl.ecart === 0 ? "Caisse juste ✔" : cl.ecart > 0 ? "Il y a " + fcfa(cl.ecart) + " en trop" : "Il manque " + fcfa(-cl.ecart)) + '</b><br>Comptés : ' + fcfa(cl.compte) + ' · attendus : ' + fcfa(cl.attendu) + '</div><button class="btn btn-vert btn-bloc" type="button" style="margin-top:8px" data-s="rapport-cloture">Envoyer ce rapport sur WhatsApp</button>';
  h += '</div>';
  var hist = (v.clotures || []).slice(0, 30);
  h += '<div class="carte"><h3>Dernières clôtures</h3>' + (hist.length ? hist.map(function (c) { return '<div class="rang"><div class="g"><b>' + esc(dateFr(c.date)) + '</b><small>Ventes ' + fcfa(c.ca) + ' · comptés ' + fcfa(c.compte) + '</small></div><div style="text-align:right"><b class="' + (c.ecart === 0 ? "pos" : "neg") + '">' + (c.ecart === 0 ? "Juste" : signe(c.ecart)) + '</b></div></div>'; }).join("") : '<p class="gris">Aucune clôture pour le moment.</p>') + '</div>';
  return h;
}
function rapportCloture() {
  var v = E.vue, j = v.journee, cl = (v.clotures || []).filter(function (c) { return c.date === j.date; })[0]; if (!cl) return;
  var t = "*NOOGÓ — Clôture du " + dateFr(j.date) + "*\n\nVentes : *" + fcfa(j.ca) + "* (" + j.qte + " articles)\n" + j.parPaiement.map(function (x) { return "• " + x.nom + " : " + fcfa(x.total); }).join("\n") + "\nDépenses : " + fcfa(j.depenses) + "\n\nEspèces attendues : " + fcfa(cl.attendu) + "\nEspèces comptées : " + fcfa(cl.compte) + "\n*" + (cl.ecart === 0 ? "Caisse juste ✔" : cl.ecart > 0 ? "En trop : " + fcfa(cl.ecart) : "Manque : " + fcfa(-cl.ecart)) + "*" + (cl.note ? "\nRemarque : " + cl.note : "");
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
}

/* ----- Journal des modifications ----- */
function vJournal(v) {
  var j = v.journal || [];
  var h = '<div class="carte"><h3>Journal des modifications</h3><p class="astuce">Tout ce qui est ajouté, modifié ou supprimé dans le suivi est noté ici avec la date et l\'heure. Rien ne peut être effacé de ce journal.</p>';
  if (!j.length) return h + '<p class="gris">Aucune modification notée pour le moment.</p></div>';
  h += j.map(function (x) {
    var d = new Date(x.t), p = function (n) { return String(n).padStart(2, "0"); };
    var quand = p(d.getDate()) + "/" + p(d.getMonth() + 1) + " à " + p(d.getHours()) + "h" + p(d.getMinutes());
    var sup = /^Supprim/.test(x.a);
    return '<div class="rang"><div class="g"><b>' + esc(x.a) + '</b><small>' + esc(x.r || "") + '</small></div><div style="text-align:right"><small style="white-space:nowrap">' + quand + '</small>' + (sup ? '<br><span class="badge" style="background:#fde8e4;color:#9b2c1d">supprimé</span>' : '') + '</div></div>';
  }).join("");
  return h + '</div>';
}

/* ----- Production ----- */
function vProduction(v) {
  var h = '<button class="btn btn-or" type="button" data-s="ouvrir" data-v="lot">+ Nouvelle production</button>';
  if (E.ouvert === "lot") {
    h += '<div class="formulaire"><h3>Nouvelle production</h3><div class="grille2"><div><label for="fl-d">Jour</label><input type="date" id="fl-d" value="' + jourJ(0) + '"></div><div><label for="fl-n">Nom du lot</label><input type="text" id="fl-n" maxlength="60" placeholder="Ex : Baobab 3"></div></div>' +
      '<label for="fl-c">Dépenses totales du lot (F)</label><input type="number" id="fl-c" inputmode="numeric" min="0" placeholder="Ex : 34800"><small style="display:block;margin-top:4px;color:#6b6b5e">Pour des <b>Kit Noogó</b> : mettez seulement ce que vous avez acheté (brochettes, aloco, frites, gâteau, emballage). Le pot de vanille est retiré du stock tout seul et son coût est ajouté au coût du kit.</small>';
    for (var i = 0; i < E.nbLignesLot; i++) h += '<div class="grille2"><div><label>Produit</label><select class="fl-p">' + optionsProduits(v) + '</select></div><div><label>Quantité</label><input class="fl-q" type="number" inputmode="numeric" min="0" placeholder="Ex : 50"></div></div>';
    h += '<button class="btn btn-clair btn-petit" type="button" style="margin-top:8px" data-s="ligne-lot">+ Un autre format dans ce lot</button>' +
      '<div id="fl-m-box" style="' + ((v.comptages || []).some(function (c) { return c.date === jourJ(0); }) ? "" : "display:none") + '"><label for="fl-m">Un comptage du soir existe déjà pour ce jour. Ces pots sont…</label><select id="fl-m"><option value="">Automatique (recommandé)</option><option value="apres">Pour demain : pas encore dans le reste compté</option><option value="avant">Déjà là quand j\'ai compté : oubli de ma part</option></select><p class="astuce">« Pour demain » : la production ne change jamais les ventes du jour.</p></div>' +
      '<p class="astuce">Le coût de revient de chaque pot = dépenses ÷ nombre total de pots. Il sert à calculer vos marges.</p>' +
      '<div style="display:flex;gap:10px;margin-top:6px"><button class="btn btn-or" type="button" data-s="enregistrer-lot">Enregistrer</button><button class="btn btn-clair" type="button" data-s="fermer">Annuler</button></div></div>';
  }
  h += '<div class="carte" style="margin-top:12px"><h3>Productions</h3>' + (v.lots.length ? v.lots.map(function (l) {
    var noms = {}; v.produits.forEach(function (p) { noms[p.id] = p.nom; });
    return '<div class="rang"><div class="g"><b>' + esc(l.nom) + '</b> · ' + esc(dateFr(l.date)) + '<small>' + l.lignes.map(function (x) { return x.qte + " × " + esc(noms[x.produitId] || x.produitId); }).join(" · ") + '<br>Coût de revient : ' + fcfa(l.coutUnitaire) + ' / pot</small></div><div style="text-align:right"><b>' + fcfa(l.cout) + '</b><br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="lot" data-id="' + esc(l.id) + '">Supprimer</button></div></div>';
  }).join("") : '<p class="gris">Aucune production notée.</p>') + '</div>';
  return h;
}

/* ----- Dépenses (la production y est comptée : c'est de l'argent sorti de la caisse) ----- */
function vDepenses(v) {
  var p = periodeCourante();
  var dans = function (d) { d = String(d || "").slice(0, 10); return (!p.du || d >= p.du) && (!p.au || d <= p.au); };
  var liste = v.depenses.filter(function (d) { return dans(d.date) && !HORS_DEPENSES.test(d.categorie || ""); });
  var lots = (v.lots || []).filter(function (l) { return !l.depart && dans(l.date); });
  var noms = {}; v.produits.forEach(function (x) { noms[x.id] = x.nom; });
  var somme = function (arr, f) { return arr.reduce(function (s, x) { return s + (Number(f(x)) || 0); }, 0); };
  var frais = somme(liste.filter(function (d) { return d.classe === "charge"; }), function (d) { return d.montant; });
  var achats = somme(liste.filter(function (d) { return d.classe === "achat"; }), function (d) { return d.montant; });
  var prod = somme(lots, function (l) { return l.cout; });
  var h = selPeriode();
  h += '<div class="kpis"><div class="kpi gros"><small>Argent sorti de la caisse · ' + esc(nomPeriode()) + '</small><b>' + fcfa(frais + achats + prod) + '</b><small>dépenses ' + fcfa(frais) + (achats ? " + achats " + fcfa(achats) : "") + ' + production ' + fcfa(prod) + '</small></div></div>';
  h += '<button class="btn btn-or" type="button" data-s="ouvrir" data-v="depense">+ Dépense</button>';
  if (E.ouvert === "depense") {
    h += '<div class="formulaire"><h3>Dépense</h3><div class="grille2"><div><label for="fd-d">Jour</label><input type="date" id="fd-d" value="' + jourJ(0) + '"></div><div><label for="fd-m">Montant (F)</label><input type="number" id="fd-m" inputmode="numeric" min="1"></div></div>' +
      '<label for="fd-c">Catégorie</label><select id="fd-c">' + categoriesDepense(v).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join("") + '</select>' +
      '<label for="fd-t">Description</label><input type="text" id="fd-t" maxlength="120" placeholder="Ex : Gaz, impression, salaire de Hamed…">' +
      '<label for="fd-mode">Paiement (facultatif)</label><select id="fd-mode"><option value="">—</option><option>Espèces</option><option>Orange Money</option><option>Moov Money</option><option>Wave</option><option>Autre</option></select>' +
      '<p class="astuce">Les productions se notent dans « Production » : elles apparaissent ici toutes seules, sans être comptées deux fois.</p>' +
      '<div style="display:flex;gap:10px;margin-top:6px"><button class="btn btn-or" type="button" data-s="enregistrer-depense">Enregistrer</button><button class="btn btn-clair" type="button" data-s="fermer">Annuler</button></div></div>';
  }
  var tout = liste.map(function (d) { return { t: "dep", d: String(d.date).slice(0, 10), x: d }; }).concat(lots.map(function (l) { return { t: "lot", d: String(l.date).slice(0, 10), x: l }; }))
    .sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
  h += '<div class="carte" style="margin-top:12px"><h3>Dépenses et productions</h3>' + (tout.length ? tout.map(function (it) {
    if (it.t === "lot") {
      var l = it.x;
      return '<div class="rang"><div class="g"><b>Production · ' + esc(l.nom) + '</b><small>' + esc(dateFr(l.date)) + ' · ' + l.lignes.map(function (x) { return x.qte + " × " + esc(noms[x.produitId] || x.produitId); }).join(", ") + ' <span class="badge badge-or">Production</span></small></div><div style="text-align:right"><b>' + fcfa(l.cout) + '</b><br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="lot" data-id="' + esc(l.id) + '">Supprimer</button></div></div>';
    }
    var d = it.x, plus = d.classe === "apport" || d.classe === "emprunt";
    if (d.auto) return '<div class="rang"><div class="g"><b>' + esc(d.description || d.categorie) + '</b><small>' + esc(dateFr(d.date)) + ' · ' + esc(d.categorie) + ' · automatique <span class="badge badge-or">Pack</span></small></div><div style="text-align:right"><b>' + fcfa(d.montant) + '</b></div></div>';
    return '<div class="rang"><div class="g"><b>' + esc(d.description || d.categorie) + '</b><small>' + esc(dateFr(d.date)) + ' · ' + esc(d.categorie) + (d.vendeur ? " · " + esc(d.vendeur) : "") + (d.mode ? " · " + esc(d.mode) : "") + '</small></div><div style="text-align:right"><b class="' + (plus ? "pos" : "") + '">' + (plus ? "+" : "") + fcfa(d.montant) + '</b><br><button class="btn btn-brun btn-petit" type="button" data-s="archiver" data-t="depense" data-etat="1" data-id="' + esc(d.id) + '">Archiver</button> <button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="depense" data-id="' + esc(d.id) + '">Supprimer</button></div></div>';
  }).join("") : '<p class="gris">Aucune dépense sur cette période.</p>') + '</div>';
  return h;
}

/* ----- Écarts de stock : « vous avez compté plus que prévu » ----- */
function vEcarts(v) {
  var L = (v.ajustements || []).slice().reverse();
  var h = '<div class="carte"><h3>Écarts de stock</h3><p class="astuce"><b>Qu\'est-ce que c\'est ?</b> Chaque soir vous comptez ce qu\'il reste. Ici, vous avez compté <b>plus de pots</b> que ce que l\'application pensait avoir. Le plus souvent : une production que vous n\'avez pas notée, ou une vente notée deux fois. <b>L\'argent n\'est pas touché</b> : le stock est simplement remis à jour avec votre comptage.</p>' +
    (L.length ? '<button class="btn btn-clair btn-bloc" type="button" data-s="ecart-tous">Tout accepter (ne plus m\'alerter pour ces ' + L.length + ' écarts)</button>' : '') + '</div>';
  if (!L.length) return h + '<div class="alerte vert"><b>Rien à corriger ✅</b><br><small>Aucun surplus à vérifier.</small></div>';
  h += L.map(function (a) {
    var st = (v.stock || []).filter(function (x) { return x.produitId === a.produitId || x.id === a.produitId; })[0] || {};
    var cm = Math.round((st.coutMoyen || 0) * a.qte);
    var vs = (v.ventes || []).filter(function (x) { return x.produitId === a.produitId && x.date === a.date; }).slice(0, 8);
    return '<div class="carte"><b>' + esc(dateFr(a.date)) + ' · ' + esc(a.nom) + '</b><p style="margin:6px 0">Vous avez compté <b>' + a.qte + ' pot' + (a.qte > 1 ? "s" : "") + ' de plus</b> que prévu.</p>' +
      '<p class="astuce"><b>Cas 1 :</b> vous avez fait ' + a.qte + ' pot(s) sans le noter.</p>' +
      '<button class="btn btn-or btn-bloc" type="button" data-s="ecart-direct" data-d="' + esc(a.date) + '" data-p="' + esc(a.produitId) + '" data-q="' + a.qte + '" data-c="' + cm + '">✅ Oui, noter ' + a.qte + ' pot(s) produits' + (cm ? ' (coût estimé ' + fcfa(cm) + ')' : '') + '</button>' +
      '<p class="astuce" style="margin-top:10px"><b>Cas 2 :</b> une vente a été notée deux fois' + (vs.length ? ' — touchez « Supprimer » sur la vente en double :' : '. Aucune vente de ce produit ce jour-là.') + '</p>' +
      vs.map(function (x) { return '<div class="rang" style="align-items:center"><span style="flex:1">' + x.qte + ' × ' + esc(a.nom) + (x.pointVente ? ' · ' + esc(x.pointVente) : '') + '</span><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="vente" data-id="' + esc(x.id) + '">Supprimer</button></div>'; }).join("") +
      '<p class="astuce" style="margin-top:10px"><b>Cas 3 :</b> vous ne savez pas / ce n\'est pas grave.</p>' +
      '<button class="btn btn-clair btn-bloc" type="button" data-s="ecart-ok" data-cle="' + esc(a.ref + "|" + a.produitId) + '">Ne plus m\'alerter pour celui-ci</button></div>';
  }).join("");
  return h;
}

/* ----- Commandé / livré / payé ----- */
var ETAPES_CMD = { "a-livrer": ["À livrer", "Commandées, pas encore livrées"], "livree-a-confirmer": ["Livrées, paiement à confirmer", "Livrées : vérifiez le paiement mobile"], livree: ["Livrées et payées", "Terminées"], annulee: ["Annulées", ""] };
function vCommandes(v) {
  var p = v.pipeline || { etapes: {}, aRecuperer: 0, liste: [] }, g = p.etapes || {};
  var h = '<div class="carte"><h3>Commandé · livré · payé</h3><p class="astuce">Où en sont les commandes passées sur le site.</p>' +
    '<div class="kpis"><div class="kpi"><small>Argent encore à récupérer</small><b class="' + (p.aRecuperer > 0 ? "neg" : "pos") + '">' + fcfa(p.aRecuperer) + '</b><small>livraisons à faire + paiements à confirmer</small></div>' +
    '<div class="kpi"><small>Livrées et payées</small><b class="pos">' + fcfa((g.livree || {}).m || 0) + '</b><small>' + ((g.livree || {}).n || 0) + ' commande(s)</small></div></div>';
  ["a-livrer", "livree-a-confirmer", "livree", "annulee"].forEach(function (k) {
    var x = g[k] || { n: 0, m: 0 }; h += '<div class="rang"><span style="flex:1"><b>' + ETAPES_CMD[k][0] + '</b>' + (ETAPES_CMD[k][1] ? '<br><small class="gris">' + ETAPES_CMD[k][1] + '</small>' : "") + '</span><span style="text-align:right"><b>' + x.n + '</b><br><small class="gris">' + fcfa(x.m) + '</small></span></div>';
  });
  h += '</div><div class="carte"><h3>Dernières commandes</h3>' + ((p.liste || []).length ? p.liste.map(function (c) {
    var couleur = c.etape === "livree" ? "pos" : c.etape === "annulee" ? "gris" : "neg";
    return '<div class="rang" style="align-items:flex-start"><div class="g"><b>' + esc(c.nom || "Client") + '</b><small>' + esc(dateFr(String(c.date).slice(0, 10))) + ' · ' + esc(c.source) + ' · ' + esc(c.mode === "retrait" ? "retrait" : "livraison") + '</small></div><div style="text-align:right"><b>' + fcfa(c.montant) + '</b><br><small class="' + couleur + '">' + esc(ETAPES_CMD[c.etape][0]) + '</small></div></div>';
  }).join("") : '<p class="gris">Aucune commande pour l\'instant.</p>') + '</div>';
  return h;
}

/* ----- Liens de publicité ----- */
var CANAUX_PUB = [["facebook", "Facebook"], ["tiktok", "TikTok"], ["instagram", "Instagram"], ["whatsapp", "Statut WhatsApp"], ["affiche", "Affiche / flyer"], ["boutique", "Boutique partenaire"]];
function pubDuPeriode(v) { var s = 0; (v.depenses || []).forEach(function (d) { if (dansPeriode(d.date) && /Publicité/i.test(d.categorie || "")) s += d.montant || 0; }); return s; }
function vPub(v) {
  var base = location.origin, S2 = v.sources || [], pct = (v.config && v.config.pubMaxPct) || 0, pub = pubDuPeriode(v), ca = v.bilan.ca || 0;
  var h = '<div class="carte"><h3>Liens de publicité</h3><p class="astuce">Mettez le bon lien dans chaque publicité. Chaque commande garde son origine, et vous voyez ci-dessous quelle pub rapporte.</p>' +
    CANAUX_PUB.map(function (c) { var l = base + "/?src=" + c[0]; var st = S2.filter(function (x) { return x.source === c[0]; })[0]; return '<div class="rang" style="align-items:center"><div class="g"><b>' + c[1] + '</b><small style="word-break:break-all">' + esc(l) + '</small>' + (st ? '<small class="pos">' + st.commandes + ' commande(s) · ' + fcfa(st.ca) + ' livrés</small>' : '<small class="gris">pas encore de commande</small>') + '</div><button class="btn btn-clair btn-petit" type="button" data-s="pub-copier" data-v="' + esc(l) + '">Copier</button></div>'; }).join("") + '</div>';
  var autres = S2.filter(function (x) { return !CANAUX_PUB.some(function (c) { return c[0] === x.source; }); });
  if (autres.length) h += '<div class="carte"><h3>Autres provenances</h3>' + autres.map(function (x) { return '<div class="rang"><span style="flex:1">' + esc(x.source) + '</span><span>' + x.commandes + ' cmd · ' + fcfa(x.ca) + '</span></div>'; }).join("") + '</div>';
  h += '<div class="carte"><h3>Dépense de publicité</h3><div class="rang"><span style="flex:1">Pub sur la période</span><b>' + fcfa(pub) + '</b></div><div class="rang"><span style="flex:1">Ventes sur la période</span><b>' + fcfa(ca) + '</b></div><div class="rang"><span style="flex:1">La pub représente</span><b class="' + (pct && ca > 0 && pub / ca * 100 > pct ? "neg" : "") + '">' + (ca > 0 ? Math.round(pub / ca * 100) + " %" : "—") + '</b></div>' +
    '<label for="pb-pct">M\'alerter si la pub dépasse (% des ventes)</label><input type="number" id="pb-pct" inputmode="numeric" min="0" max="100" value="' + (pct || "") + '" placeholder="Ex : 20"><button class="btn btn-or btn-bloc" type="button" data-s="pub-seuil" style="margin-top:8px">Enregistrer le seuil</button></div>';
  return h;
}

/* ----- Argent : apports et emprunts, à part des dépenses ----- */
var HORS_DEPENSES = /^(Apport|Remboursement|Emprunt)/i;
function categoriesDepense(v) { return (v.categories || []).filter(function (c) { return !HORS_DEPENSES.test(c); }); }
var TYPES_ARGENT = {
  apport: { cat: "Apport d'argent (+)", titre: "Apport d'argent", signe: 1, aide: "De l'argent à vous, mis dans la caisse. Il ne se rembourse pas forcément.", libelle: "Qui l'a mis / pourquoi" },
  emprunt: { cat: "Emprunt reçu (+, à rembourser)", titre: "Emprunt reçu", signe: 1, aide: "De l'argent emprunté. Il entre en caisse mais reste une dette à rembourser.", libelle: "Prêté par qui" },
  rembEmprunt: { cat: "Remboursement d'emprunt (−)", titre: "Remboursement d'emprunt", signe: -1, aide: "Vous rendez de l'argent emprunté : la dette diminue.", libelle: "Rendu à qui" },
  remb: { cat: "Remboursement d'apport (−)", titre: "Apport repris", signe: -1, aide: "Vous reprenez de l'argent que vous aviez apporté.", libelle: "Pourquoi" }
};
function totArgent(b) {
  var t = { apport: 0, remb: 0, emprunt: 0, rembEmprunt: 0 };
  (b.mouvementsArgent || []).forEach(function (m) { t[m.type] = (t[m.type] || 0) + m.montant; });
  return t;
}
function plusTardArgent(k) { try { return localStorage.getItem("noogo_pt_" + k) === jourJ(0); } catch (e) { return false; } }
/* Les deux cartes de décision : manque en caisse (à expliquer) et remboursement possible. Affichées dans le Résumé et dans Argent. */
function cartesArgent(b) {
  var h = "";
  if (b.ecart > 0 && !plusTardArgent("ecart")) h += '<div class="alerte"><b>⚠️ ' + fcfa(b.ecart) + ' manquent en caisse</b><br><small>Les dépenses (production, achats…) ont dépassé l\'argent qui était en caisse. D\'où vient cet argent ?</small>' +
    '<div class="grille2" style="margin-top:8px"><button class="btn btn-or btn-petit" type="button" data-s="arg-ouvrir" data-v="emprunt" data-m="' + b.ecart + '">C\'est un emprunt</button><button class="btn btn-clair btn-petit" type="button" data-s="arg-ouvrir" data-v="apport" data-m="' + b.ecart + '">C\'est mon argent (apport)</button></div>' +
    '<button class="btn btn-clair btn-petit" type="button" data-s="arg-plustard" data-v="ecart" style="margin-top:6px">Plus tard</button></div>';
  if (b.caisse > 0 && b.dette > 0 && !plusTardArgent("remb")) h += '<div class="alerte vert"><b>💡 Vous avez ' + fcfa(b.caisse) + ' en caisse et ' + fcfa(b.dette) + ' à rendre.</b><br><small>Voulez-vous rembourser une partie ? Les ventes restent dans la caisse tant que vous ne validez pas.</small>' +
    '<div class="grille2" style="margin-top:8px"><button class="btn btn-vert btn-petit" type="button" data-s="arg-ouvrir" data-v="rembEmprunt" data-m="' + Math.min(b.caisse, b.dette) + '">Rembourser</button><button class="btn btn-clair btn-petit" type="button" data-s="arg-plustard" data-v="remb">Plus tard</button></div></div>';
  return h;
}
function ligneMvt(m) {
  var T = TYPES_ARGENT[m.type] || { titre: m.type, signe: 1 };
  return '<div class="rang" style="align-items:flex-start"><div class="g"><b>' + esc(T.titre) + (m.description ? " · " + esc(m.description) : "") + '</b><small>' + esc(dateFr(m.date)) + (m.mode ? " · " + esc(m.mode) : "") + (m.horsCaisse ? " · argent personnel" : "") + '</small></div><div style="text-align:right"><b class="' + (T.signe > 0 ? "pos" : "neg") + '">' + (T.signe > 0 ? "+" : "−") + fcfa(m.montant) + '</b><br><button class="btn btn-clair btn-petit" type="button" data-s="supprimer" data-t="depense" data-id="' + esc(m.id) + '">Supprimer</button></div></div>';
}
function vArgent(v) {
  var b = v.bilan, A = E.arg || (E.arg = { ouvert: null }), M = (b.mouvementsArgent || []).slice().reverse(), t = totArgent(b);
  var dts = (b.dettesParPersonne || []);
  var h = '<div class="kpis"><div class="kpi"><small>Argent en caisse</small><b>' + fcfa(b.caisse) + '</b><small>ventes − dépenses, jamais sous 0</small></div>' +
    '<div class="kpi"><small>Emprunts à rendre</small><b class="' + (b.dette > 0 ? "neg" : "pos") + '">' + fcfa(b.dette) + '</b><small>' + (b.dette > 0 ? "ce que vous devez" : "rien à rendre ✅") + '</small></div></div>';
  h += cartesArgent(b);
  h += '<div class="grille2" style="margin:10px 0"><button class="btn btn-or" type="button" data-s="arg-ouvrir" data-v="apport">+ Apport d\'argent</button><button class="btn btn-or" type="button" data-s="arg-ouvrir" data-v="emprunt">+ Emprunt reçu</button>' +
    '<button class="btn btn-vert" type="button" data-s="arg-ouvrir" data-v="rembEmprunt">− Rembourser un emprunt</button><button class="btn btn-clair" type="button" data-s="arg-ouvrir" data-v="remb">− Reprendre un apport</button></div>';
  if (A.ouvert && TYPES_ARGENT[A.ouvert]) {
    var T = TYPES_ARGENT[A.ouvert], reste = dts.filter(function (x) { return x.reste > 0; });
    var qui = A.ouvert === "rembEmprunt" && reste.length
      ? '<label for="ag-t">À qui vous rendez</label><select id="ag-t">' + reste.map(function (x) { return '<option value="' + esc(x.nom) + '">' + esc(x.nom) + ' — reste ' + fcfa(x.reste) + '</option>'; }).join("") + '</select>'
      : '<label for="ag-t">' + T.libelle + '</label><input type="text" id="ag-t" maxlength="120" placeholder="Nom de la personne ou de la banque">' +
        ((A.ouvert === "emprunt" && dts.length) ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">' + dts.map(function (x) { return '<button class="btn btn-clair btn-petit" type="button" data-s="arg-nom" data-v="' + esc(x.nom) + '">' + esc(x.nom) + '</button>'; }).join("") + '</div>' : "");
    h += '<div class="formulaire"><h3>' + T.titre + '</h3><p class="astuce">' + T.aide + '</p><div class="grille2"><div><label for="ag-d">Date</label><input type="date" id="ag-d" value="' + jourJ(0) + '"></div><div><label for="ag-m">Montant (F)</label><input type="number" id="ag-m" inputmode="numeric" min="1" value="' + (A.montant || "") + '"></div></div>' + qui +
      (A.ouvert === "rembEmprunt" ? '<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="ag-hc"> Payé avec mon argent personnel (pas avec la caisse)</label>' : '') +
      '<label for="ag-mode">Moyen (facultatif)</label><select id="ag-mode"><option value="">—</option><option>Espèces</option><option>Orange Money</option><option>Moov Money</option><option>Wave</option><option>Autre</option></select>' +
      '<div style="display:flex;gap:10px;margin-top:8px"><button class="btn btn-or" type="button" data-s="arg-enregistrer" data-v="' + A.ouvert + '">Enregistrer</button><button class="btn btn-clair" type="button" data-s="arg-fermer">Annuler</button></div></div>';
  }
  var dus = dts.filter(function (x) { return x.reste > 0; });
  if (dus.length) h += '<div class="carte"><h3>Qui je dois rembourser</h3>' + dus.map(function (x) { return '<div class="rang"><span style="flex:1">' + esc(x.nom) + '<br><small class="gris">emprunté ' + fcfa(x.emprunte) + ' · rendu ' + fcfa(x.rembourse) + '</small></span><b class="neg">' + fcfa(x.reste) + '</b></div>'; }).join("") + '<div class="rang" style="font-weight:800"><span style="flex:1">Total à rendre</span><b class="neg">' + fcfa(b.dette) + '</b></div></div>';
  var emp = M.filter(function (m) { return m.type === "emprunt" || m.type === "rembEmprunt"; }), apo = M.filter(function (m) { return m.type === "apport" || m.type === "remb"; });
  h += '<div class="carte"><h3>Emprunts et remboursements</h3><p class="astuce">Emprunté : ' + fcfa(t.emprunt) + ' · Rendu : ' + fcfa(t.rembEmprunt) + '</p>' + (emp.length ? emp.map(ligneMvt).join("") : '<p class="gris">Aucun emprunt noté.</p>') + '</div>';
  h += '<div class="carte"><h3>Apports (argent à vous)</h3><p class="astuce">Total apporté : ' + fcfa(t.apport) + (t.remb ? ' · repris : ' + fcfa(t.remb) : "") + '. Ce n\'est pas une dette.</p>' + (apo.length ? apo.map(ligneMvt).join("") : '<p class="gris">Aucun apport noté.</p>') + '</div>';
  return h;
}

/* ----- Prospection : boutiques, entreprises, partenaires ----- */
var STAT_PR = { "a-contacter": "À contacter", contacte: "Contacté", devis: "Devis envoyé", gagne: "Client gagné ✅", perdu: "Perdu" };
var TYPE_PR = { boutique: "Boutique", entreprise: "Entreprise", partenaire: "Partenaire", evenement: "Événement", autre: "Autre" };
function vProspects(v) {
  var L = v.prospects || [], auj = jourJ(0), P = E.pr || (E.pr = { edit: null, filtre: "actifs" });
  var enCours = L.filter(function (x) { return x.statut !== "gagne" && x.statut !== "perdu"; });
  var relances = enCours.filter(function (x) { return x.prochaine && x.prochaine <= auj; });
  var gagnes = L.filter(function (x) { return x.statut === "gagne"; });
  var somme = function (a) { return a.reduce(function (m, x) { return m + (x.mensuel || 0); }, 0); };
  var h = '<div class="carte"><h3>Prospection</h3><p class="astuce">Les boutiques, entreprises et partenaires à convaincre. Notez chaque contact, la date où le rappeler, et ce qu\'il pourrait commander par mois. Les chiffres ci-dessous sont des <b>espoirs</b> : seuls les clients « gagnés » comptent.</p>' +
    '<div class="kpis"><div class="kpi"><small>À suivre</small><b>' + enCours.length + '</b></div><div class="kpi"><small>Clients gagnés</small><b class="pos">' + gagnes.length + '</b><small>' + fcfa(somme(gagnes)) + ' / mois</small></div><div class="kpi"><small>Espoir en cours</small><b>' + fcfa(somme(enCours)) + '</b><small>par mois, pas acquis</small></div></div>' +
    '<button class="btn btn-or btn-bloc" type="button" data-s="pr-nouveau">+ Nouveau prospect</button></div>';
  if (relances.length) h += '<div class="alerte rouge"><b>📞 ' + relances.length + ' à rappeler aujourd\'hui ou en retard :</b><br>' + relances.map(function (x) { return esc(x.nom) + " (" + dateFr(x.prochaine) + ")"; }).join(" · ") + '</div>';
  if (P.edit) {
    var x = P.edit === "new" ? { statut: "a-contacter", type: "boutique", prochaine: jourJ(2) } : (L.filter(function (y) { return y.id === P.edit; })[0] || {});
    var opt = function (o, cur) { return Object.keys(o).map(function (k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + '>' + esc(o[k]) + '</option>'; }).join(""); };
    h += '<div class="carte"><h3>' + (P.edit === "new" ? "Nouveau prospect" : "Modifier") + '</h3><div class="formulaire">' +
      '<label for="pr-nom">Nom (boutique, entreprise…)</label><input type="text" id="pr-nom" maxlength="80" value="' + esc(x.nom || "") + '">' +
      '<div class="grille2"><div><label for="pr-type">Type</label><select id="pr-type">' + opt(TYPE_PR, x.type) + '</select></div><div><label for="pr-stat">Où j\'en suis</label><select id="pr-stat">' + opt(STAT_PR, x.statut) + '</select></div></div>' +
      '<div class="grille2"><div><label for="pr-contact">Personne à voir</label><input type="text" id="pr-contact" maxlength="60" value="' + esc(x.contact || "") + '"></div><div><label for="pr-tel">Téléphone</label><input type="tel" id="pr-tel" inputmode="tel" value="' + esc(x.tel || "") + '"></div></div>' +
      '<div class="grille2"><div><label for="pr-pro">Rappeler le</label><input type="date" id="pr-pro" value="' + esc(x.prochaine || "") + '"></div><div><label for="pr-men">Peut commander par mois (F)</label><input type="number" id="pr-men" inputmode="numeric" min="0" value="' + (x.mensuel || "") + '"></div></div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="pr-rec"' + (x.recurrent ? " checked" : "") + '> Commande régulière (chaque semaine / chaque mois)</label>' +
      '<label for="pr-note">Note (ce qu\'il a dit, ce qu\'il veut)</label><textarea id="pr-note" rows="3" maxlength="400">' + esc(x.note || "") + '</textarea>' +
      '<div style="display:flex;gap:10px;margin-top:8px"><button class="btn btn-or" type="button" data-s="pr-enregistrer" data-id="' + (P.edit === "new" ? "" : esc(P.edit)) + '">Enregistrer</button><button class="btn btn-clair" type="button" data-s="pr-fermer">Annuler</button></div></div></div>';
  }
  var filtres = [["actifs", "En cours"], ["gagne", "Gagnés"], ["perdu", "Perdus"], ["tous", "Tous"]];
  h += '<div class="sous">' + filtres.map(function (f) { return '<button type="button" data-s="pr-filtre" data-v="' + f[0] + '" aria-pressed="' + (P.filtre === f[0]) + '">' + f[1] + '</button>'; }).join("") + '</div>';
  var vis = L.filter(function (x) { return P.filtre === "tous" || (P.filtre === "actifs" ? (x.statut !== "gagne" && x.statut !== "perdu") : x.statut === P.filtre); });
  h += vis.length ? vis.map(function (x) {
    var tel = String(x.tel || "").replace(/\D/g, ""); if (tel.length === 8) tel = "226" + tel;
    var msg = "Bonjour " + (x.contact || "") + ", c'est Noogó (glaces naturelles, Karpala). Je vous appelle pour vous proposer nos glaces pour " + x.nom + ". Puis-je vous passer un échantillon ?";
    return '<div class="rang" style="align-items:flex-start"><div class="g"><b>' + esc(x.nom) + '</b><small>' + esc(TYPE_PR[x.type] || "") + ' · ' + esc(STAT_PR[x.statut] || "") + (x.prochaine ? ' · rappeler le ' + esc(dateFr(x.prochaine)) : "") + (x.mensuel ? ' · ' + fcfa(x.mensuel) + '/mois' : "") + (x.recurrent ? " · régulier" : "") + '</small>' + (x.note ? '<small>' + esc(x.note) + '</small>' : "") + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' + (tel ? '<a class="btn btn-vert btn-petit" target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(msg) + '">WhatsApp</a>' : "") + '<button class="btn btn-clair btn-petit" type="button" data-s="pr-modifier" data-id="' + esc(x.id) + '">Modifier</button></div></div>';
  }).join("") : '<p class="gris">Rien ici pour l\'instant.</p>';
  var S2 = v.sources || [];
  if (S2.length) h += repliable("D'où viennent mes commandes", '<p class="astuce">Ajoutez <b>?src=facebook</b> (ou tiktok, whatsapp, boutique…) au bout du lien du site dans chaque publicité. Les commandes sans lien comptent « direct ».</p>' + S2.map(function (x) { return '<div class="rang"><span style="flex:1">' + esc(x.source) + '</span><span>' + x.commandes + ' cmd · livrées ' + x.livrees + ' · ' + fcfa(x.ca) + '</span></div>'; }).join(""));
  return h;
}

/* ----- Simulateur d'objectif (jamais présenté comme acquis) ----- */
function vSimulateur(v) {
  var o = v.objectif || {}, b = o.b || {}, auj = jourJ(0), cf = v.config;
  var j = function (a, c) { return Math.round((Date.parse(c) - Date.parse(a)) / 86400000); };
  var fin = o.au < auj ? o.au : auj;
  var ecoules = Math.max(1, j(o.du, fin) + 1), restants = Math.max(0, j(auj, o.au));
  var caJour = b.ca / ecoules, potsJour = b.quantite / ecoules;
  var margePot = b.quantite > 0 ? b.margeBrute / b.quantite : 0, caPot = b.quantite > 0 ? b.ca / b.quantite : 0;
  var autresJour = (b.charges || 0) / ecoules, fixesJour = (b.chargesFixesMois || 0) / 30;
  var reste = o.net - b.resultat;
  var h = '<div class="carte"><h3>Objectif : ' + fcfa(o.net) + ' de bénéfice net</h3><p class="astuce">Du ' + dateFr(o.du) + ' au ' + dateFr(o.au) + ' · ' + restants + ' jour' + (restants > 1 ? "s" : "") + ' restant' + (restants > 1 ? "s" : "") + '. <b>C\'est un calcul à partir de vos vrais chiffres, pas un résultat : rien n\'est acquis.</b></p>' +
    '<div class="kpis"><div class="kpi"><small>Bénéfice net réel jusqu\'ici</small><b class="' + (b.resultat >= 0 ? "pos" : "neg") + '">' + signe(b.resultat) + '</b></div><div class="kpi"><small>Il reste à gagner</small><b>' + fcfa(Math.max(0, reste)) + '</b></div></div>';
  if (reste <= 0) h += '<div class="alerte">Objectif dépassé sur le papier. Vérifiez que toutes les dépenses sont notées.</div>';
  else if (restants <= 0) h += '<div class="alerte rouge">La période est terminée : il manque ' + fcfa(reste) + '.</div>';
  else if (margePot <= 0) h += '<div class="alerte rouge">Pas assez de ventes notées pour calculer la marge par pot.</div>';
  else {
    var netJour = reste / restants, potsReq = (netJour + autresJour + fixesJour) / margePot, caReq = potsReq * caPot;
    h += '<h4>Ce qu\'il faut chaque jour, jusqu\'au ' + dateFr(o.au) + '</h4>' +
      '<div class="rang"><span style="flex:1">Bénéfice net par jour</span><b>' + fcfa(netJour) + '</b></div>' +
      '<div class="rang"><span style="flex:1">+ charges fixes par jour</span><b>' + fcfa(fixesJour) + '</b></div>' +
      '<div class="rang"><span style="flex:1">+ pub et autres dépenses par jour (rythme actuel)</span><b>' + fcfa(autresJour) + '</b></div>' +
      '<div class="rang"><span style="flex:1">÷ gain moyen par pot (' + fcfa(margePot) + ')</span><b>' + Math.ceil(potsReq) + ' pots par jour</b></div>' +
      '<div class="rang"><span style="flex:1">Ventes nécessaires par jour</span><b>' + fcfa(caReq) + '</b></div>' +
      '<div class="rang"><span style="flex:1">Ventes réelles par jour (moyenne)</span><b>' + fcfa(caJour) + ' · ' + Math.round(potsJour * 10) / 10 + ' pots</b></div>' +
      '<div class="alerte ' + (caReq > caJour * 3 ? "rouge" : "") + '"><b>Il faut vendre ' + (caJour > 0 ? "environ " + Math.round(caReq / caJour * 10) / 10 + " fois plus" : "beaucoup plus") + ' qu\'aujourd\'hui.</b><br><small>Les clients réguliers (boutiques, entreprises, événements) sont le moyen le plus réaliste d\'augmenter. Voir Prospection.</small></div>';
    var ga = (v.prospects || []).filter(function (x) { return x.statut === "gagne"; }), mens = ga.reduce(function (m, x) { return m + (x.mensuel || 0); }, 0);
    var mp = b.ca > 0 ? b.margeBrute / b.ca : 0;
    h += '<div class="rang"><span style="flex:1">Déjà signés (' + ga.length + ' clients gagnés)</span><b>' + fcfa(mens) + '/mois → ≈ ' + fcfa(mens * mp * restants / 30) + ' de gain d\'ici la fin</b></div>';
  }
  h += '</div>';
  h += repliable("Changer l'objectif", '<div class="formulaire"><label for="ob-net">Bénéfice net visé (F)</label><input type="number" id="ob-net" inputmode="numeric" value="' + o.net + '"><div class="grille2"><div><label for="ob-du">Du</label><input type="date" id="ob-du" value="' + esc(o.du) + '"></div><div><label for="ob-au">Au</label><input type="date" id="ob-au" value="' + esc(o.au) + '"></div></div><button class="btn btn-or btn-bloc" type="button" data-s="ob-enregistrer" style="margin-top:8px">Enregistrer l\'objectif</button></div>');
  return h;
}

/* ----- Réglages ----- */
function vParams(v) {
  var c = v.config;
  var h1 = '<div class="carte"><h3>Caisse</h3><p class="astuce">Argent que vous aviez en caisse à la date de départ. La caisse actuelle = ce départ + ventes − productions − dépenses + apports.</p>' +
    '<div class="grille2"><div><label for="pa-cd">Caisse de départ (F)</label><input type="number" id="pa-cd" inputmode="numeric" value="' + c.caisseDepart + '"></div><div><label for="pa-dep">À partir du</label><input type="date" id="pa-dep" value="' + esc(c.depuis) + '"></div></div></div>';
  var cf = (c.chargesFixes || []).map(function (x) { return x.nom + " : " + x.montant; }).join("\n");
  h1 += '<div class="carte"><h3>Charges fixes du mois</h3><p class="astuce">Une par ligne, « nom : montant par mois ». Elles sont comptées automatiquement dans votre résultat, au prorata des jours. <b>Ne les notez plus en Dépenses</b> (sinon elles comptent deux fois). Les emprunts n\'en font pas partie.</p><textarea id="pa-cf" rows="8" placeholder="Loyer : 20000">' + esc(cf) + '</textarea><div class="grille2" style="align-items:end"><div><label for="pa-cfd">Compter à partir du</label><input type="date" id="pa-cfd" value="' + esc(c.chargesFixesDepuis || c.depuis || "") + '"></div><button class="btn btn-clair" type="button" data-s="cf-modele">Mettre mes charges habituelles</button></div><p class="astuce">Total par mois : <b>' + fcfa((c.chargesFixes || []).reduce(function (m, x) { return m + x.montant; }, 0)) + '</b> · Ce qui n\'est pas fixe (publicité, imprévus) se note en Dépenses.</p></div>';
  var h2 = '<div class="carte"><h3>Objectifs de vente</h3><p class="astuce">Ils s\'affichent avec une barre de progression dans « Analyse ». Laissez 0 pour ne pas en avoir.</p><div class="grille2"><div><label for="pa-oj">Objectif du jour (F)</label><input type="number" id="pa-oj" inputmode="numeric" min="0" value="' + (c.objectifJour || 0) + '"></div><div><label for="pa-om">Objectif du mois (F)</label><input type="number" id="pa-om" inputmode="numeric" min="0" value="' + (c.objectifMois || 0) + '"></div></div></div>';
  h2 += '<div class="carte"><h3>Points de vente</h3><p class="astuce">Un par ligne. Facultatif : « En ligne » existe toujours (commandes du site).</p><textarea id="pa-pv" rows="4">' + esc(c.pointsVente.join("\n")) + '</textarea></div>';
  var h3 = '<div class="carte"><h3>Coût de revient par défaut</h3><p class="astuce">Utilisé seulement tant qu\'aucune production n\'est notée pour ce produit (sinon c\'est le coût réel des lots).</p>' +
    v.produits.filter(function (p) { return p.actif || p.interne; }).map(function (p) { return '<div class="rang"><span style="flex:1">' + esc(p.nom) + '</span><input type="number" inputmode="numeric" min="0" style="width:110px;min-height:40px" data-cout="' + esc(p.id) + '" value="' + (c.couts[p.id] || "") + '" placeholder="0"></div>'; }).join("") + '</div>';
  h3 += '<div class="carte"><h3>Produits non vendus sur le site</h3><p class="astuce">Ex : un petit pot à 400 F, des esquimaux… Ils sont suivis (stock, marge) mais n\'apparaissent pas sur le site.</p>' +
    c.internes.map(function (p, i) { return '<div class="grille2" style="margin-bottom:6px;align-items:center"><input type="text" data-int-nom="' + i + '" value="' + esc(p.nom) + '"><div style="display:flex;gap:6px"><input type="number" inputmode="numeric" min="0" data-int-prix="' + i + '" value="' + p.prix + '"><button class="btn btn-clair btn-petit" type="button" data-s="retirer-interne" data-i="' + i + '">✕</button></div></div>'; }).join("") +
    '<div class="grille2" style="align-items:center"><input type="text" id="pa-in-nom" placeholder="Nom du produit"><input type="number" id="pa-in-prix" inputmode="numeric" min="0" placeholder="Prix (F)"></div></div>';
  var h = repliable("💰 Caisse et charges fixes", h1, true) + repliable("🎯 Objectifs et points de vente", h2) + repliable("📦 Produits et coûts", h3);
  h += '<button class="btn btn-or btn-bloc" type="button" data-s="enregistrer-params">Enregistrer les réglages</button>';
  var av = "";
  av += '<div class="carte"><h3>Reprendre mon ancien classeur</h3><p class="astuce">Ajoute les productions, ventes, dépenses et pertes du 03 au 08 octobre déjà notées dans votre classeur. À faire une seule fois (refaire ne crée pas de doublons).</p><button class="btn btn-clair" type="button" data-s="importer">Reprendre l\'historique</button></div>';
  av += '<div class="carte" style="border:2px solid #c62828"><h3>Nouveau départ (tout remettre à zéro)</h3><p class="astuce">Efface toutes les anciennes productions, ventes, pertes, dépenses et comptages. Le chiffre d\'affaires, les pertes et le résultat repartent de 0. Vous gardez seulement votre <b>caisse</b> et votre <b>stock restant</b>. Un fichier de sauvegarde est téléchargé avant, au cas où.</p>' +
    '<button class="btn btn-clair" type="button" data-s="depart-ouvrir">' + (E.depart ? "Fermer" : "Préparer le nouveau départ") + '</button>' + (E.depart ? vDepart(v) : "") + '</div>';
  h += repliable("Outils avancés (ancien classeur, nouveau départ)", av, E.depart);
  return h;
}
function vDepart(v) {
  var stock = {}; (v.stock || []).forEach(function (s) { stock[s.id] = s; });
  var lignes = v.produits.filter(function (p) { return p.actif || p.interne || (stock[p.id] && stock[p.id].theorique > 0); }).map(function (p) {
    var s = stock[p.id] || {}, q = Math.max(0, Math.round(s.theorique || 0)), cu = Math.round(s.coutMoyen || (v.config.couts && v.config.couts[p.id]) || 0);
    return '<div class="rang" style="align-items:center"><span style="flex:1">' + esc(p.nom) + '</span><input type="number" inputmode="numeric" min="0" style="width:74px;min-height:40px" data-nd-q="' + esc(p.id) + '" value="' + q + '" aria-label="Stock restant"><input type="number" inputmode="numeric" min="0" style="width:84px;min-height:40px" data-nd-c="' + esc(p.id) + '" value="' + cu + '" aria-label="Coût par pot"></div>';
  }).join("");
  return '<div class="formulaire"><label for="nd-caisse">Caisse actuelle réelle (F) : espèces + Orange Money + Wave</label><input type="number" id="nd-caisse" inputmode="numeric" value="' + Math.round(v.bilan.caisse || 0) + '"><p class="astuce">Peut être négatif (ex : -41600) : l\'argent déjà dépensé sera simplement soustrait des prochaines ventes.</p><label for="nd-date">Date du départ (le suivi repart de ce jour)</label><input type="date" id="nd-date" value="' + jourJ(-1) + '">' +
    '<p class="astuce" style="margin-top:12px"><b>Stock restant aujourd\'hui</b> : pour chaque produit, le nombre de pots que vous avez vraiment, et le coût de revient d\'un pot (colonne de droite). Mettez 0 s\'il n\'y en a plus.</p>' +
    '<div class="rang" style="font-size:12px;color:var(--gris)"><span style="flex:1">Produit</span><span style="width:74px;text-align:center">Pots</span><span style="width:84px;text-align:center">Coût / pot</span></div>' + lignes +
    '<label style="margin-top:10px">Pour confirmer, tapez le mot <b>ZERO</b></label><input type="text" id="nd-conf" autocomplete="off" placeholder="ZERO">' +
    '<button class="btn btn-bloc" type="button" data-s="depart-valider" style="background:#c62828;color:#fff;margin-top:10px">Tout effacer et repartir de zéro</button></div>';
}

/* ---------- actions ---------- */
function val(id) { var e = $(id); return e ? e.value : ""; }
function ok(msg) { E.message = ""; A.toast(msg, "ok"); }
function envoyer(action, extra, msg, fin) {
  return charge(action, extra).then(function () { E.ouvert = null; ok(msg); if (fin) fin(); rendre(); }).catch(function () {});
}
function paramsLus() {
  var c = JSON.parse(JSON.stringify(E.vue.config));
  c.caisseDepart = Number(val("pa-cd")) || 0; c.depuis = val("pa-dep"); c.objectifJour = Number(val("pa-oj")) || 0; c.objectifMois = Number(val("pa-om")) || 0;
  c.chargesFixes = val("pa-cf").split("\n").map(function (l) { var m = l.match(/^(.*?)[:=]\s*([\d\s.,]+)\s*(?:F|FCFA)?\s*$/i); return m ? { nom: m[1].trim(), montant: Number(m[2].replace(/[^\d]/g, "")) || 0 } : null; }).filter(function (x) { return x && x.nom && x.montant > 0; });
  c.chargesFixesDepuis = val("pa-cfd");
  c.pointsVente = val("pa-pv").split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
  c.couts = {}; document.querySelectorAll("[data-cout]").forEach(function (e) { if (e.value !== "") c.couts[e.getAttribute("data-cout")] = Number(e.value) || 0; });
  document.querySelectorAll("[data-int-nom]").forEach(function (e) { c.internes[+e.getAttribute("data-int-nom")].nom = e.value; });
  document.querySelectorAll("[data-int-prix]").forEach(function (e) { c.internes[+e.getAttribute("data-int-prix")].prix = Number(e.value) || 0; });
  var nom = val("pa-in-nom").trim();
  if (nom) {
    var id = nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "produit";
    while (E.vue.produits.some(function (p) { return p.id === id; }) || c.internes.some(function (p) { return p.id === id; })) id += "-2";
    c.internes.push({ id: id, nom: nom, prix: Number(val("pa-in-prix")) || 0 });
  }
  return c;
}
function csv(lignes, colonnes) {
  var q = function (x) { x = x == null ? "" : String(x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
  return "﻿" + [colonnes.map(function (c) { return q(c[1]); }).join(";")].concat(lignes.map(function (l) { return colonnes.map(function (c) { return q(l[c[0]]); }).join(";"); })).join("\r\n");
}
/*XLSX-DEBUT*/
/* Mini-générateur de classeur Excel (.xlsx) : s'ouvre dans Excel, Google Sheets, Google Drive, LibreOffice */
var CRC_T = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { var c = 0xFFFFFFFF, i; for (i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function octets(txt) { return new TextEncoder().encode(txt); }
function zipStocke(fichiers) {
  var parts = [], centr = [], pos = 0, i;
  var u16 = function (n) { return [n & 255, (n >> 8) & 255]; }, u32 = function (n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; };
  for (i = 0; i < fichiers.length; i++) {
    var nom = octets(fichiers[i][0]), d = octets(fichiers[i][1]), crc = crc32(d);
    var loc = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(d.length), u32(d.length), u16(nom.length), u16(0));
    parts.push(new Uint8Array(loc), nom, d);
    centr.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(d.length), u32(d.length), u16(nom.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(pos))), nom);
    pos += loc.length + nom.length + d.length;
  }
  var tailleC = 0; centr.forEach(function (c) { tailleC += c.length; });
  var fin = new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(fichiers.length), u16(fichiers.length), u32(tailleC), u32(pos), u16(0)));
  var tout = parts.concat(centr, [fin]), total = 0; tout.forEach(function (p) { total += p.length; });
  var res = new Uint8Array(total), o = 0; tout.forEach(function (p) { res.set(p, o); o += p.length; });
  return res;
}
function xmlEsc(t) { return String(t == null ? "" : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function colLettre(n) { var s = ""; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function xlsx(feuilles) {
  var f = [], wb = "", rels = "", ct = "";
  feuilles.forEach(function (fe, i) {
    var nomF = String(fe.nom).replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 31);
    var larg = [];
    var lignes = fe.lignes.map(function (l, r) {
      return '<row r="' + (r + 1) + '">' + l.map(function (c, k) {
        var ref = colLettre(k) + (r + 1), len = String(c == null ? "" : c).length; larg[k] = Math.max(larg[k] || 8, Math.min(48, len + 2));
        if (typeof c === "number" && isFinite(c)) return '<c r="' + ref + '"' + (r === 0 ? ' s="1"' : "") + '><v>' + c + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + (r === 0 ? ' s="1"' : "") + '><is><t xml:space="preserve">' + xmlEsc(c) + '</t></is></c>';
      }).join("") + '</row>';
    }).join("");
    f.push(["xl/worksheets/sheet" + (i + 1) + ".xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + larg.map(function (w, k) { return '<col min="' + (k + 1) + '" max="' + (k + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + '</cols><sheetData>' + lignes + '</sheetData></worksheet>']);
    wb += '<sheet name="' + xmlEsc(nomF) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    rels += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
    ct += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
  });
  var n = feuilles.length;
  f.unshift(["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct + '</Types>']);
  f.push(["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
  f.push(["xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + wb + '</sheets></workbook>']);
  f.push(["xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
  f.push(["xl/styles.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F5A2E"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
  return zipStocke(f);
}
/*XLSX-FIN*/

/* Envoi : feuille de partage du téléphone (Google Drive, Gmail, WhatsApp, Sheets…) ou téléchargement */
function partager(nom, donnees, mime, titre) {
  var fichier;
  try { fichier = new File([donnees], nom, { type: mime }); } catch (e) { fichier = null; }
  if (fichier && navigator.canShare && navigator.canShare({ files: [fichier] }) && navigator.share) {
    return navigator.share({ files: [fichier], title: titre || nom }).catch(function (e) { if (e && e.name === "AbortError") return; telechargerFichier(nom, donnees, mime); });
  }
  telechargerFichier(nom, donnees, mime);
  A.toast("Fichier téléchargé : ouvrez-le avec Google Sheets, Drive ou Excel, ou envoyez-le par WhatsApp.", "ok");
}
function telechargerFichier(nom, donnees, mime) {
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([donnees], { type: mime })); a.download = nom;
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
var MIME_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
function classeurComplet() {
  return appel("export").then(function (d) {
    var v = E.vue, nb = function (x) { return Math.round(Number(x) || 0); };
    var feuilles = [
      { nom: "Ventes", lignes: [["Date", "Produit", "Quantité", "Chiffre d'affaires (F)", "Coût (F)", "Marge (F)", "Point de vente", "Vendeur", "Paiement", "Origine"]].concat((d.ventes || []).map(function (x) { return [x.date, x.nom, nb(x.qte), nb(x.montant), nb(x.cout), nb(x.montant - x.cout), x.canal || "", x.vendeur || "", x.paiement || "", x.source || ""]; })) },
      { nom: "Dépenses", lignes: [["Date", "Catégorie", "Description", "Montant (F)", "Paiement"]].concat((d.depenses || []).map(function (x) { return [x.date, x.categorie, x.description || "", nb(x.montant), x.mode || ""]; })) },
      { nom: "Productions", lignes: [["Date", "Lot", "Produits", "Quantité", "Coût total (F)", "Coût par pot (F)"]].concat((d.lots || []).map(function (x) { return [x.date, x.nom || "", (x.lignes || []).map(function (l) { return l.qte + " × " + l.produitId; }).join(", "), nb(x.quantite), nb(x.cout), nb(x.coutUnitaire)]; })) },
      { nom: "Pertes", lignes: [["Date", "Produit", "Quantité", "Type", "Coût (F)"]].concat((d.pertes || []).map(function (x) { return [x.date, x.nom, nb(x.qte), (E.vue.typesPerte || {})[x.type] || x.type, nb(x.cout)]; })) },
      { nom: "Stock", lignes: [["Produit", "Stock actuel", "Coût moyen (F)", "Valeur du stock (F)", "Produit au total", "Vendu", "Perdu"]].concat((d.stock || []).map(function (x) { return [x.nom, nb(x.theorique), nb(x.coutMoyen), nb(x.valeur), nb(x.produit), nb(x.vendu), nb(x.perdu)]; })) },
      { nom: "Rentabilité", lignes: [["Produit", "Prix (F)", "Coût de revient (F)", "Marge par pot (F)", "Marge (%)", "Vendu (30 j)", "Marge gagnée (30 j)", "En stock", "À produire demain"]].concat(((v.analyse || {}).produits || []).map(function (p) { return [p.nom, nb(p.prix), nb(p.coutU), nb(p.margeU), p.margePct, nb(p.vendu30), nb(p.marge30), nb(p.theorique), nb(p.aProduire)]; })) },
      { nom: "Clôtures", lignes: [["Date", "Ventes (F)", "Fond de caisse (F)", "Espèces attendues (F)", "Espèces comptées (F)", "Écart (F)", "Remarque"]].concat((v.clotures || []).map(function (c) { return [c.date, nb(c.ca), nb(c.fond), nb(c.attendu), nb(c.compte), nb(c.ecart), c.note || ""]; })) }
    ];
    return partager("Noogo-classeur-" + jourJ(0) + ".xlsx", xlsx(feuilles), MIME_XLSX, "Classeur Noogó");
  }).catch(function (e) { if (!e.silencieux) A.toast(e.message || "Impossible de préparer le classeur.", "err"); });
}

function telecharger(nom, contenu) {
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" })); a.download = nom;
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- Rapports (WhatsApp) : résumé détaillé en message + rapport complet en fichier ---------- */
var NOMS_PERIODE = { jour: "Aujourd'hui", hier: "Hier", semaine: "7 derniers jours", mois: "Ce mois", "mois-dernier": "Mois dernier", tout: "Depuis le début" };
function nomPeriode() { return E.periode === "perso" ? "Du " + dateFr(E.du) + " au " + dateFr(E.au) : NOMS_PERIODE[E.periode]; }
function dansPeriode(d) { var p = periodeCourante(); return (!p.du || d >= p.du) && (!p.au || d <= p.au); }
function ligneTitre(t) { return "━━━━━━━━━━━━━━\n*" + t + "*"; }
function construireRapport(complet) {
  var v = E.vue, b = v.bilan, pr = v.precedent, T = [];
  var noms = {}; v.produits.forEach(function (p) { noms[p.id] = court(p.nom); });
  var nTitre = 0, titre = function (t) { return ligneTitre(++nTitre + ". " + t); };
  var pk = v.packs || { liste: [], pots: 0 }, pots = b.quantite;
  T.push("🍦 *NOOGÓ — RAPPORT DE GESTION*", nomPeriode() + " · édité le " + dateFr(jourJ(0)) + "/" + jourJ(0).slice(0, 4));
  T.push("", titre("RÉSULTATS"));
  T.push("Chiffre d'affaires : *" + fcfa(b.ca) + "* (" + pots + " pots vendus)");
  if (pr && pr.ca) T.push("   vs période d'avant : " + (b.ca >= pr.ca ? "▲ +" : "▼ ") + Math.round((b.ca - pr.ca) / pr.ca * 100) + " % (" + fcfa(pr.ca) + ")");
  var pubW = pubDuPeriode(E.vue); if (pubW > 0) T.push("Publicité : " + fcfa(pubW) + (b.ca > 0 ? " (" + Math.round(pubW / b.ca * 100) + " % des ventes)" : ""));
  T.push("Coût des produits vendus : " + fcfa(b.cout), "Marge brute : " + fcfa(b.margeBrute) + " (" + b.margePct + " %)");
  if (b.pertes) T.push("Pertes / offerts (au coût) : " + fcfa(b.pertes));
  T.push("Dépenses (hors production) : " + fcfa(b.charges)); if (b.chargesFixes) { T.push("Charges fixes (salaires, loyer, courant… au prorata) : " + fcfa(b.chargesFixes)); (b.chargesFixesDetail || []).forEach(function (x) { T.push("   · " + x.nom + " : " + fcfa(x.periode)); }); } T.push("Production payée : " + fcfa(b.production), "*RÉSULTAT NET : " + signe(b.resultat) + "*");
  T.push("", titre("TRÉSORERIE ET STOCK"), "Caisse théorique : *" + fcfa(b.caisse) + "*", "Valeur du stock (au coût) : " + fcfa(b.valeurStock));
  var ob = v.analyse && v.analyse.objectifs;
  if (ob && ob.jour > 0) T.push("Objectif du jour : " + fcfa(ob.caJour) + " / " + fcfa(ob.jour) + " (" + Math.round(ob.caJour / ob.jour * 100) + " %)");
  if (ob && ob.mois > 0) T.push("Objectif du mois : " + fcfa(ob.caMois) + " / " + fcfa(ob.mois) + " (" + Math.round(ob.caMois / ob.mois * 100) + " %)");
  var mq = (v.comptesEsp || []).filter(function (x) { return dansPeriode(x.date) && x.ecart < 0 && x.statut !== "accepte"; });
  if (mq.length) { T.push("⚠ Manques de caisse : " + fcfa(-mq.reduce(function (a, x) { return a + x.ecart; }, 0))); mq.forEach(function (x) { T.push("   " + dateFr(x.date) + " · " + x.vendeur + " : " + fcfa(-x.ecart)); }); }
  if (b.achats) T.push("Achats de marchandises à revendre : " + fcfa(b.achats));
  var MA = b.mouvementsArgent || [], TA = totArgent(b), ligneWA = function (m) { var TT = TYPES_ARGENT[m.type] || { titre: m.type, signe: 1 }; return "   " + dateFr(m.date) + " · " + TT.titre + (m.description ? " (" + m.description + ")" : "") + " : " + (TT.signe > 0 ? "+" : "−") + fcfa(m.montant) + (m.horsCaisse ? " (argent personnel)" : ""); };
  T.push("", titre("ARGENT : CAISSE, APPORTS, EMPRUNTS"), "Argent en caisse : " + fcfa(b.caisse), "Apports reçus (argent à vous, pas une dette) : " + fcfa(TA.apport - TA.remb), "Emprunts à rendre : *" + fcfa(b.dette) + "*");
  (b.dettesParPersonne || []).filter(function (x) { return x.reste > 0; }).forEach(function (x) { T.push("   · " + x.nom + " : " + fcfa(x.reste)); });
  T.push("Déjà rendu : " + fcfa(TA.rembEmprunt));
  if (b.ecart > 0) T.push("⚠️ À expliquer : " + fcfa(b.ecart) + " manquent en caisse (dépenses plus grandes que l'argent en caisse).");
  var mE = MA.filter(function (m) { return m.type === "emprunt" || m.type === "rembEmprunt"; }), mA = MA.filter(function (m) { return m.type === "apport" || m.type === "remb"; });
  T.push("", "Emprunts et remboursements :"); if (mE.length) mE.forEach(function (m) { T.push(ligneWA(m)); }); else T.push("   Aucun.");
  T.push("Apports :"); if (mA.length) mA.forEach(function (m) { T.push(ligneWA(m)); }); else T.push("   Aucun.");
  T.push("", titre("VENTES PAR PRODUIT"));
  if (b.parProduit.length) b.parProduit.forEach(function (p) { T.push("• " + court(p.nom) + " : " + p.qte + " → " + fcfa(p.ca)); }); else T.push("Aucune vente.");
  if (pk.liste.length) {
    T.push("", titre("PACKS ET UNITÉS"));
    lignesPacks(v).forEach(function (x) { T.push("• " + x.nom + " × " + x.qte + " (" + fcfa(x.prix) + ") : " + x.contenu + " → " + (x.gain < 0 ? "PERTE " + fcfa(-x.gain) : "gain " + fcfa(x.gain)) + " par pack" + (x.choix ? " (estimé)" : "")); });
    T.push("• Pots dans des packs : " + pk.pots, "• Pots à l'unité : " + Math.max(0, pots - pk.pots));
  }
  var lieux = b.parPoint.filter(function (p) { return p.nom && p.nom !== "Non précisé"; });
  if (lieux.length) { T.push("", titre("LIEUX DE VENTE")); lieux.forEach(function (p) { T.push("• " + p.nom + " : " + p.qte + " pots → " + fcfa(p.ca)); }); }
  var vend = (b.parVendeur || []).filter(function (p) { return p.nom && p.nom !== "Comptage du soir"; });
  if (vend.length) { T.push("", titre("VENTES PAR PERSONNE")); vend.forEach(function (p) { T.push("• " + p.nom + " : " + p.qte + " pots → " + fcfa(p.ca)); }); }
  var pai = (b.parPaiement || []).filter(function (p) { return p.nom && p.nom !== "Comptage du soir"; });
  if (pai.length) { T.push("", titre("MODES DE PAIEMENT")); pai.forEach(function (p) { T.push("• " + p.nom + " : " + fcfa(p.ca)); }); }
  T.push("", titre("VENTES PAR JOUR"));
  if (b.parJour.length) b.parJour.forEach(function (j) { T.push("• " + dateFr(j.date) + " : " + fcfa(j.ca) + " (" + j.qte + " pots)" + (j.depenses ? " · dépenses " + fcfa(j.depenses) : "")); }); else T.push("Aucune vente.");
  var dep = v.depenses.filter(function (d) { return dansPeriode(d.date) && !/^(Apport|Remboursement|Emprunt)/i.test(d.categorie || ""); }).sort(function (x, y) { return x.date < y.date ? -1 : 1; });
  T.push("", titre("DÉPENSES"));
  if (b.parCategorie.length) b.parCategorie.forEach(function (c) { T.push("• " + c.nom + " : " + fcfa(c.total)); }); else T.push("Aucune dépense.");
  T.push("", titre("STOCK ACTUEL"));
  var st = v.stock.filter(function (x) { return x.theorique || x.vendu; });
  if (st.length) st.forEach(function (x) { T.push("• " + noms[x.id] + (noms[x.id] ? "" : court(x.nom)) + " : *" + x.theorique + "*" + (x.theorique < 0 ? " ⚠" : x.theorique <= 5 && x.actif ? " (bas)" : "")); }); else T.push("Aucun stock.");
  var al = [];
  if (b.alertes.length) al.push("⚠ Stock négatif : " + b.alertes.map(function (a) { return court(a.nom); }).join(", "));
  if (b.margeBrute < 0) al.push("⚠ Marge négative");
  if (al.length) T.push("", ligneTitre("ALERTES"), al.join("\n"));
  if (complet) {
    T.push("", ligneTitre("DÉTAIL DE TOUTES LES VENTES"));
    var ve = v.ventes.slice().sort(function (x, y) { return x.date < y.date ? -1 : 1; });
    if (ve.length) ve.forEach(function (x) { T.push(dateFr(x.date) + " · " + court(x.nom) + " ×" + x.qte + " = " + fcfa(x.montant) + (x.vendeur && x.vendeur !== "Comptage du soir" ? " · " + x.vendeur : "") + (x.paiement && x.paiement !== "Comptage du soir" ? " · " + x.paiement : "") + (x.source === "site" ? " (commande site " + (x.ref || "") + ")" : x.source === "comptage" ? " (reste du soir)" : "")); }); else T.push("Aucune vente.");
    T.push("", ligneTitre("DÉTAIL DE TOUTES LES DÉPENSES"));
    if (dep.length) dep.forEach(function (d) { T.push(dateFr(d.date) + " · " + d.categorie + (d.description ? " — " + d.description : "") + " = " + fcfa(d.montant)); }); else T.push("Aucune dépense.");
    T.push("", ligneTitre("PRODUCTIONS"));
    var lo = v.lots.filter(function (l) { return dansPeriode(l.date) && !l.depart; });
    if (lo.length) lo.forEach(function (l) { T.push(dateFr(l.date) + " · " + l.nom + " : " + l.lignes.map(function (x) { return x.qte + " × " + (noms[x.produitId] || x.produitId); }).join(", ") + " — coût " + fcfa(l.cout)); }); else T.push("Aucune production.");
    if (v.pertes.length) { T.push("", ligneTitre("PERTES, OFFERTS, DÉGUSTATIONS")); v.pertes.forEach(function (x) { T.push(dateFr(x.date) + " · " + court(x.nom) + " ×" + x.qte + " · " + (v.typesPerte[x.type] || x.type) + " · coût " + fcfa(x.cout)); }); }
  }
  T.push("", "— Noogó · glaces naturelles, Karpala");
  return T.join("\n");
}
function nomPack(n) { return String(n || "").replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\u274C\u2705]/gu, "").replace(/\s*livraison non incluse/i, "").replace(/\s+/g, " ").trim(); }
function lignesPacks(v) {
  var pk = v.packs || { liste: [] }, cout = {}, noms = {}, som = 0, nb = 0;
  v.stock.forEach(function (x) { cout[x.id] = x.coutMoyen || 0; noms[x.id] = court(x.nom); if (x.coutMoyen > 0 && x.actif) { som += x.coutMoyen; nb++; } });
  var moy = nb ? som / nb : 0;
  return pk.liste.map(function (x) {
    var contenu, c;
    if (x.compo && x.compo.length) { contenu = x.compo.map(function (k) { return k.qte + " " + (noms[k.id] || k.id).replace(/ petit format| grand format/i, ""); }).join(" + "); c = x.compo.reduce(function (a, k) { return a + k.qte * (cout[k.id] || 0); }, 0); }
    else { contenu = x.pots + " pots au choix"; c = x.pots * moy; }
    return { nom: nomPack(x.nom), qte: x.qte, prix: x.prix, contenu: contenu, gain: Math.round(x.prix - c), choix: !(x.compo && x.compo.length) };
  });
}
function court(n) { return String(n || "").replace(/^Crème glacée\s+/i, ""); }
function rapportPdf() {
  var v = E.vue, b = v.bilan, pk = v.packs || { liste: [], pots: 0 }, ob = (v.analyse && v.analyse.objectifs) || {};
  var X = function (t) { return esc(String(t == null ? "" : t)); };
  var kp = function (t, val, c, sub) { return '<div class="k"><small>' + t + '</small><b style="color:' + (c || "#2b1b12") + '">' + val + '</b>' + (sub ? '<small style="display:block;margin-top:1px">' + sub + '</small>' : '') + '</div>'; };
  var tab = function (tete, lignes) { var vide = !tete.join(""); return '<table>' + (vide ? '' : '<tr>') + (vide ? '' : tete.map(function (t, i) { return '<th' + (i && tete[i] !== "Raison" ? ' class="d"' : '') + '>' + t + '</th>'; }).join("") + '</tr>') + lignes.map(function (l) { return '<tr>' + l.map(function (c, i) { return '<td' + ((i > 0 && tete[i] !== "Raison") ? ' class="d"' : '') + '>' + X(c) + '</td>'; }).join("") + '</tr>'; }).join("") + '</table>'; };
  var mq = (v.comptesEsp || []).filter(function (x) { return dansPeriode(x.date) && x.ecart < 0 && x.statut !== "accepte"; });
  var dep = v.depenses.filter(function (d) { return dansPeriode(d.date) && !/^(Apport|Remboursement|Emprunt)/i.test(d.categorie || ""); }).sort(function (x, y) { return x.date < y.date ? -1 : 1; });
  var st = v.stock.filter(function (x) { return (x.theorique || x.vendu) && !x.inconnu && !/^Ancien produit/i.test(x.nom); });
  var h = '<h1>🍦 Noogó — Rapport de gestion</h1><p class="sub">' + X(nomPeriode()) + ' · édité le ' + dateFr(jourJ(0)) + '/' + jourJ(0).slice(0, 4) + '</p>';
  var chT = (b.charges || 0) + (b.chargesFixes || 0);
  h += '<h2>1. Résultat de la période (ventes moins coûts)</h2>' + tab(["", ""], [["Ventes (chiffre d'affaires)", fcfa(b.ca)], ["− Coût des glaces vendues (" + b.quantite + " pots)", "− " + fcfa(b.cout)], ["= Marge sur les ventes (" + b.margePct + " %)", fcfa(b.margeBrute)], ["− Charges : publicité, loyer, courant, matériel, emballage…", "− " + fcfa(chT)]].concat(b.pertes ? [["− Pertes et produits offerts", "− " + fcfa(b.pertes)]] : [], [["= RÉSULTAT NET (gagné ou perdu)", signe(b.resultat)]]));
  h += '<p style="font-size:12px;color:#555;margin:4px 0 0">Seul le coût des glaces <b>vendues</b> est compté. Les glaces fabriquées mais pas encore vendues restent en stock : ce n\'est pas une dépense perdue.</p>';
  var pubL = dep.filter(function (d) { return /publicit/i.test(d.categorie || ""); }), pubInf = pubL.filter(function (d) { return /influenc/i.test(d.categorie || ""); }).reduce(function (x, d) { return x + (Number(d.montant) || 0); }, 0), pubT = pubL.reduce(function (x, d) { return x + (Number(d.montant) || 0); }, 0);
  if (pubT > 0) h += '<h2>Publicité</h2>' + tab(["", ""], [["Publicité en ligne / recharges", fcfa(pubT - pubInf)], ["Influenceurs", fcfa(pubInf)], ["TOTAL publicité", fcfa(pubT)], ["Part des ventes", b.ca > 0 ? Math.round(pubT / b.ca * 100) + " %" : "—"]]);
  h += '<h2>2. Production et stock (pas une dépense)</h2>' + tab(["", ""], [["Argent investi pour fabriquer des glaces sur la période", fcfa(b.production)], ["Valeur du stock restant (au coût)", fcfa(b.valeurStock)]]);
  h += '<h2>Caisse et objectifs</h2>' + tab(["", ""], [["Caisse théorique", fcfa(b.caisse)]].concat([["Valeur du stock (au coût)", fcfa(b.valeurStock)], ["Pots vendus", b.quantite], ["Coût des produits vendus", fcfa(b.cout)]], b.pertes ? [["Pertes / offerts (au coût)", fcfa(b.pertes)]] : [], (b.apports || b.remboursements) ? [["Apports d'argent / remboursés", fcfa(b.apports) + " / " + fcfa(b.remboursements)]] : []).concat(mq.length ? [["Manques de caisse non réglés", fcfa(-mq.reduce(function (a, x) { return a + x.ecart; }, 0))]] : [], ob.jour > 0 ? [["Objectif du jour", fcfa(ob.caJour) + " / " + fcfa(ob.jour) + " (" + Math.round(ob.caJour / ob.jour * 100) + " %)"]] : [], ob.mois > 0 ? [["Objectif du mois", fcfa(ob.caMois) + " / " + fcfa(ob.mois) + " (" + Math.round(ob.caMois / ob.mois * 100) + " %)"]] : []));
  var TAp = totArgent(b), MAp = b.mouvementsArgent || [], ligP = function (m) { var TT = TYPES_ARGENT[m.type] || { titre: m.type, signe: 1 }; return [dateFr(m.date) + "/" + String(m.date).slice(0, 4), TT.titre, (m.description || "") + (m.horsCaisse ? " (argent personnel)" : ""), (TT.signe > 0 ? "+" : "−") + fcfa(m.montant)]; };
  h += '<h2>Argent : caisse, apports, emprunts</h2>' + tab(["", ""], [["Argent en caisse", fcfa(b.caisse)], ["Apports reçus (argent à vous, pas une dette)", fcfa(TAp.apport - TAp.remb)], ["Emprunts à rendre", fcfa(b.dette)], ["Déjà rendu", fcfa(TAp.rembEmprunt)]].concat(b.ecart > 0 ? [["⚠️ À expliquer : manque en caisse", fcfa(b.ecart)]] : []));
  var duP = (b.dettesParPersonne || []).filter(function (x) { return x.reste > 0; });
  if (duP.length) h += '<h3>À qui je dois</h3>' + tab(["Personne", "Emprunté", "Rendu", "Reste"], duP.map(function (x) { return [x.nom, fcfa(x.emprunte), fcfa(x.rembourse), fcfa(x.reste)]; }));
  var pE = MAp.filter(function (m) { return m.type === "emprunt" || m.type === "rembEmprunt"; }), pA = MAp.filter(function (m) { return m.type === "apport" || m.type === "remb"; });
  h += '<h3>Emprunts et remboursements</h3>' + (pE.length ? tab(["Date", "Type", "Détail", "Montant"], pE.map(ligP)) : '<p>Aucun.</p>');
  h += '<h3>Apports</h3>' + (pA.length ? tab(["Date", "Type", "Détail", "Montant"], pA.map(ligP)) : '<p>Aucun.</p>');
  h += '<h2>Ventes par produit</h2>' + (b.parProduit.length ? tab(["Produit", "Qté", "Montant"], b.parProduit.map(function (p) { return [court(p.nom), p.qte, fcfa(p.ca)]; })) : '<p>Aucune vente.</p>');
  if (pk.liste.length) { var LP = lignesPacks(v); h += '<h2>Packs vendus</h2><table><tr><th>Pack</th><th class="d">Vendus</th><th>Contient</th><th class="d">Prix</th><th class="d">Gain/pack</th></tr>' + LP.map(function (x) { return '<tr><td>' + X(x.nom) + '</td><td class="d">' + x.qte + '</td><td>' + X(x.contenu) + '</td><td class="d">' + fcfa(x.prix) + '</td><td class="d" style="color:' + (x.gain < 0 ? "#b3261e" : "#1b7a3a") + ';font-weight:bold">' + (x.gain < 0 ? "−" : "+") + fcfa(Math.abs(x.gain)) + (x.choix ? "*" : "") + '</td></tr>'; }).join("") + '</table><p style="margin:3px 0;color:#777;font-size:11px">Pots dans des packs : ' + pk.pots + ' · à l\'unité : ' + Math.max(0, b.quantite - pk.pots) + (LP.some(function (x) { return x.choix; }) ? ' · * estimé (pack au choix)' : '') + '</p>'; }
  var lieux = b.parPoint.filter(function (p) { return p.nom && p.nom !== "Non précisé"; });
  if (lieux.length) h += '<h2>Lieux de vente</h2>' + tab(["Lieu", "Pots", "Montant"], lieux.map(function (p) { return [p.nom, p.qte, fcfa(p.ca)]; }));
  if (b.parJour.length > 1) h += '<h2>Ventes par jour</h2>' + (b.parJour.length ? tab(["Jour", "Pots", "Montant"], b.parJour.map(function (j) { return [dateFr(j.date), j.qte, fcfa(j.ca)]; })) : '<p>Aucune vente.</p>');
  var noms = {}; v.produits.forEach(function (p) { noms[p.id] = court(p.nom); });
  var lo = v.lots.filter(function (l) { return dansPeriode(l.date) && !l.depart; });
  if (lo.length) h += '<h2>Production</h2>' + tab(["Date", "Ce qui a été fabriqué", "Coût"], lo.map(function (l) { return [dateFr(l.date), l.lignes.map(function (x) { return x.qte + " " + (noms[x.produitId] || x.produitId); }).join(" + "), fcfa(l.cout)]; }));
  var pe = v.pertes.filter(function (x) { return dansPeriode(x.date); });
  if (pe.length) h += '<h2>Pertes, offerts, dégustations</h2>' + tab(["Date", "Produit", "Coût"], pe.map(function (x) { return [dateFr(x.date), x.qte + " " + court(x.nom) + " · " + (v.typesPerte[x.type] || x.type), fcfa(x.cout)]; }));
  h += '<h2>Dépenses (hors production)</h2>' + (dep.length ? tab(["Date", "Raison", "Montant"], dep.map(function (d) { return [dateFr(d.date), (d.categorie || "") + (d.description ? " — " + d.description : ""), fcfa(d.montant)]; })) : '<p>Aucune dépense hors production.</p>');
  if (b.chargesFixes) h += '<h2>Charges fixes (au prorata des jours)</h2>' + tab(["Charge", "Par mois", "Sur la période"], (b.chargesFixesDetail || []).map(function (x) { return [x.nom, fcfa(x.mois), fcfa(x.periode)]; }));
  h += '<h2>Stock restant</h2>' + (st.length ? '<div class="deux">' + st.map(function (x) { return '<div class="l"><span>' + X(court(x.nom)) + '</span><b>' + x.theorique + '</b></div>'; }).join("") + '</div>' : '<p>Aucun stock.</p>');
  h += '<p class="pied">Noogó · glaces naturelles, Karpala</p>';
  var css = '*{box-sizing:border-box}html,body{width:100%;max-width:100%}body{font-family:Arial,sans-serif;color:#2b1b12;margin:0;padding:14px;font-size:11.5px;overflow-wrap:anywhere;word-break:break-word}.deux{display:grid;grid-template-columns:1fr 1fr;column-gap:16px}.l{display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:3px 4px}h1{font-size:20px;margin:0}.sub{color:#777;margin:2px 0 12px}h2{font-size:13px;margin:10px 0 4px;color:#7a3e12;border-bottom:2px solid #f0d9c0;padding-bottom:3px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.k{background:#fbf3ea;border-radius:8px;padding:6px 9px}.k small{display:block;color:#777}.k b{font-size:15px}table{width:100%;max-width:100%;border-collapse:collapse}.l span{min-width:0}th{background:#f6e7d4;text-align:left;padding:3px 5px}td{padding:3px 5px;border-bottom:1px solid #eee}.d{text-align:right}th.d{text-align:right}tr{page-break-inside:avoid}.pied{color:#999;text-align:center;margin-top:10px}.bar{position:sticky;top:0;background:#7a3e12;color:#fff;padding:10px;margin:-14px -14px 10px;text-align:center}@media print{.bar{display:none}}';
  var doc = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rapport-Noogo-' + jourJ(0) + '</title><style>' + css + '</style></head><body><div class="bar"><button onclick="window.print()" style="font-size:15px;padding:8px 14px;border:0;border-radius:6px">Enregistrer en PDF</button><div style="font-size:12px;margin-top:4px">Dans la fenêtre qui s\'ouvre, choisissez « Enregistrer au format PDF ».</div></div>' + h + '</body></html>';
  var w = window.open("", "_blank");
  if (!w) return A.toast("Autorisez l'ouverture de fenêtre puis recommencez.", "err");
  w.document.open(); w.document.write(doc); w.document.close();
}
function rapportWA() {
  var t = construireRapport(false);
  // Un message WhatsApp reste lisible jusqu'à environ 4000 caractères : au-delà, on conseille le rapport complet
  if (t.length > 3800) t = t.slice(0, 3700).replace(/\n[^\n]*$/, "") + "\n…\n(Rapport tronqué : utilisez « Rapport complet »)";
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
}
function rapportComplet() {
  var t = construireRapport(true).replace(/\*/g, ""), nom = "Rapport-Noogo-" + jourJ(0) + ".txt";
  try {
    var f = new File([t], nom, { type: "text/plain" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: "Rapport Noogó", text: "Rapport de gestion Noogó" }).catch(function () {});
  } catch (e) {}
  telecharger(nom, "﻿" + t);
  A.toast("Rapport téléchargé : envoyez-le ensuite sur WhatsApp comme document.", "ok");
}
function clic(ev) {
  var t = ev.target.closest("[data-s]"); if (!t) return;
  var a = t.getAttribute("data-s"), v = t.getAttribute("data-v");
  E.message = "";
  switch (a) {
    case "copier-caisse":
      try { navigator.clipboard.writeText(location.origin + "/caisse.html"); A.toast("Lien copié", "ok"); } catch (e) { A.toast("Copiez le lien dans la case", "err"); } return;
    case "mot-enregistrer": return envoyer("caisse_mot", { mot: val("mot-caisse") }, "Mot secret enregistré");
    case "eq-ajouter": lireEq(); E.eq.push({ nom: "", point: (E.vue.config.pointsVente[0] || "Local"), actif: true, poste: "caissier" }); E.edit = E.eq.length - 1; return rendre();
    case "eq-modifier": lireEq(); E.edit = +t.getAttribute("data-i"); return rendre();
    case "eq-fermer": lireEq(); E.edit = null; return rendre();
    case "eq-retirer": lireEq(); if (!confirm("Retirer cette personne ? Son code et son lien ne marcheront plus.")) return; E.eq.splice(+t.getAttribute("data-i"), 1); E.edit = null; return rendre();
    case "eq-enregistrer": lireEq(); if (E.eq.some(function (m) { return !String(m.nom || "").trim(); })) return A.toast("Écrivez le nom de chaque personne.", "err"); return envoyer("equipe_save", { liste: E.eq }, "Équipe enregistrée", function () { E.eq = null; E.edit = null; });
    case "lien-copier": lireEq(); var mc = E.eq[+t.getAttribute("data-i")], lc = lienDe(mc);
      if (!lc) return A.toast("Enregistrez d'abord l'équipe.", "err");
      try { navigator.clipboard.writeText(lc); A.toast("Lien de " + mc.nom + " copié", "ok"); } catch (e) { window.prompt("Copiez ce lien :", lc); } return;
    case "lien-wa": lireEq(); var mw = E.eq[+t.getAttribute("data-i")], lw = lienDe(mw);
      if (!lw) return A.toast("Enregistrez d'abord l'équipe.", "err");
      var tw = "Bonjour " + mw.nom + " 👋\nVoici ta caisse Noogó (" + nomPoste(mw.poste).toLowerCase() + ") :\n" + lw + "\n\n1. Ouvre ce lien sur ton téléphone (avec Chrome).\n2. Touche « Installer l'application ».\n3. Ta caisse s'ouvre toute seule.\nTon code personnel : " + mw.code + "\n⚠ Ce lien est pour toi seul(e), ne le transmets pas.";
      var tel = String(mw.tel || "").replace(/\D/g, ""); if (tel.length === 8) tel = "226" + tel;
      window.open("https://wa.me/" + tel + "?text=" + encodeURIComponent(tw), "_blank", "noopener"); return;
    case "fiche": E.fiche = v || null; window.scrollTo(0, 0); return rendre();
    case "saisie": E.saisie = v || null; E.ouvert = ({ vente: "vente", perte: "perte", production: "lot", depense: "depense" })[v] || null; if (v === "production") E.nbLignesLot = 1; window.scrollTo(0, 0); return rendre();
    case "vers": com = {}; window.scrollTo(0, 0); if (!v) { E.plus = null; return rendre(); } E.sous = "plus"; E.plus = v; E.ouvert = null; return rendre();
    case "autres": E.autres = !E.autres; return rendre();
    case "archiver": return envoyer("archiver", { type: t.getAttribute("data-t"), id: t.getAttribute("data-id"), etat: t.getAttribute("data-etat") !== "0" }, t.getAttribute("data-etat") === "0" ? "Restauré" : "Archivé (il ne compte plus dans les totaux)");
    case "vendeur-archiver":
      if (!confirm("Archiver ces " + t.getAttribute("data-n") + " ligne(s) (ventes et dépenses de cette personne sur la période) ? Elles ne compteront plus dans les totaux. Vous pourrez les restaurer.")) return;
      return envoyer("vendeur_archiver", { vid: t.getAttribute("data-id") }, "Archivé");
    case "archives-vider":
      if (!confirm("Supprimer POUR TOUJOURS ces archives ? Impossible de les récupérer.")) return;
      return envoyer("archives_vider", { vid: t.getAttribute("data-id") }, "Archives supprimées");
    case "dem-ok": return envoyer("demande_decider", { id: t.getAttribute("data-id"), decision: "accepter", categorie: val("dc-" + t.getAttribute("data-id")) }, "Dépense acceptée et notée");
    case "liv-ok": return envoyer("livraison_decider", { id: t.getAttribute("data-id"), decision: "valider", mode: val("lm-" + t.getAttribute("data-id")) }, "Livraison validée : elle compte maintenant");
    case "liv-du": return envoyer("livraison_decider", { id: t.getAttribute("data-id"), decision: "du" }, "Noté : le livreur doit cet argent");
    case "liv-non": if (!confirm("Refuser cette livraison ? La commande repart dans « à livrer ».")) return; return envoyer("livraison_decider", { id: t.getAttribute("data-id"), decision: "refuser" }, "Livraison refusée");
    case "patron-creer": if (E.vue.patron && E.vue.patron.cle && !confirm("Créer un nouveau lien ? L'ancien ne marchera plus.")) return; return envoyer("patron_lien", { operation: "creer" }, "Lien créé");
    case "patron-off": return envoyer("patron_lien", { operation: "desactiver" }, "Lien désactivé : le patron ne voit plus rien");
    case "patron-on": return envoyer("patron_lien", { operation: "activer" }, "Lien réactivé");
    case "avis-st": return appelCom("avis_statut", { id: t.getAttribute("data-id"), statut: v }).then(function () { rechargerCom("avis"); rendre(); }).catch(function (e) { A.toast(e.message, "err"); });
    case "avis-sup": if (!window.confirm("Supprimer cet avis ?")) return; return appelCom("avis_suppr", { id: t.getAttribute("data-id") }).then(function () { rechargerCom("avis"); rendre(); }).catch(function (e) { A.toast(e.message, "err"); });
    case "parrain-donne": return appelCom("parrain_donne", { tel: t.getAttribute("data-tel") }).then(function () { rechargerCom("parrains"); A.toast("Récompense notée", "ok"); rendre(); }).catch(function (e) { A.toast(e.message, "err"); });
    case "offre": offreCode = t.getAttribute("data-v") || ""; return rendre();
    case "cl-copier": {
      var gg = groupesCl[parseInt(t.getAttribute("data-g"), 10)]; if (!gg || !gg.l.length) return;
      var txt = t.getAttribute("data-v") === "tels" ? gg.l.map(function (o) { return "+" + o.tel; }).join("\n") : messageClient({ nom: "", fav: "", livrees: 0 }, gg.type);
      var okc = t.getAttribute("data-v") === "tels" ? "Numéros copiés" : "Message copié";
      try { navigator.clipboard.writeText(txt).then(function () { A.toast(okc, "ok"); }, function () { window.prompt("Copiez :", txt); }); } catch (e) { window.prompt("Copiez :", txt); } return;
    }
    case "patron-copier": var lp = lienPatron(E.vue); try { navigator.clipboard.writeText(lp); A.toast("Lien copié", "ok"); } catch (e) { window.prompt("Copiez ce lien :", lp); } return;
    case "patron-wa": window.open("https://wa.me/?text=" + encodeURIComponent("Bonjour 👋\nVoici le tableau Noogó (lecture seule) : tous les chiffres à jour, sur ton téléphone.\n" + lienPatron(E.vue) + "\n\nOuvre le lien avec Chrome. Tu peux l'ajouter à l'écran d'accueil."), "_blank", "noopener"); return;
    case "valider-jour": return envoyer("valider_jour", { vid: t.getAttribute("data-vid"), date: t.getAttribute("data-date"), duId: t.getAttribute("data-duid") || "", solo: !t.getAttribute("data-duid") }, "Journée validée : elle compte maintenant dans la caisse");
    case "dp-ranger": { var sel = val("dp-" + t.getAttribute("data-id")), pr = (sel || "").split(":"), cb = null; if (!sel) return alert("Choisissez à quoi correspond ce dépôt."); if (pr[0] === "client") { var nc = prompt("Nom du client à crédit :"); if (!nc) return; cb = { type: "client", nom: nc }; } else if (pr[0] === "autre") { cb = { type: "autre", nom: prompt("Précision (facultatif) :") || "" }; } else cb = { type: pr[0], id: pr.slice(1).join(":") }; return envoyer("depot_decider", { id: t.getAttribute("data-id"), decision: "ranger", cible: cb }, "Dépôt rangé"); }
    case "dp-rejeter": return envoyer("depot_decider", { id: t.getAttribute("data-id"), decision: "rejeter" }, "Mis de côté");
    case "dp-sup": if (!confirm("Supprimer ce dépôt ?")) return; return envoyer("depot_decider", { id: t.getAttribute("data-id"), decision: "supprimer" }, "Dépôt supprimé");
    case "dp-annuler": return envoyer("depot_decider", { id: t.getAttribute("data-id"), decision: "annuler" }, "Dépôt remis en attente");
    case "dp-ajouter": { var dm = Number(val("dp-mt")) || 0; if (dm < 1) return alert("Entrez le montant."); return envoyer("depot_ajouter", { montant: dm, mode: val("dp-mode"), de: val("dp-de") }, "Dépôt noté"); }
    case "dp-coller": { var tx = val("dp-sms").trim(); if (tx.length < 10) return alert("Collez le SMS reçu."); return envoyer("depot_ajouter", { texte: tx }, "SMS lu"); }
    case "sms-creer": if (E.vue.sms && E.vue.sms.cle && !confirm("Créer une nouvelle clé ? L'application actuelle ne marchera plus tant que vous ne l'aurez pas mise à jour.")) return; return envoyer("sms_cle", { operation: "creer" }, "Clé créée");
    case "sms-off": return envoyer("sms_cle", { operation: "off" }, "Réception arrêtée");
    case "sms-on": return envoyer("sms_cle", { operation: "on" }, "Réception reprise");
    case "sms-copier": { var jt = '{"action":"sms_recu","cle":"' + ((E.vue.sms || {}).cle || "") + '","text":"%text%","from":"%from%"}'; try { navigator.clipboard.writeText(jt); A.toast("Modèle copié", "ok"); } catch (e) { alert(jt); } return; }
    case "cloturer-periode": { var cd = val("cl-date"); if (!cd) return alert("Choisissez une date."); if (!confirm("Cacher les reçus validés et payés jusqu'au " + cd + " ? Les chiffres ne changent pas.")) return; return envoyer("cloturer_periode", { date: cd }, "Écrans allégés"); }
    case "cloturer-annuler": return envoyer("cloturer_periode", { date: jourJ(-1), restaurer: true }, "Reçus remontrés");
    case "recu-paye-om": return envoyer("recu_payer", { id: t.getAttribute("data-id"), mode: "Orange Money" }, "Marqué payé (Orange/Wave)");
    case "recu-paye": return envoyer("recu_payer", { id: t.getAttribute("data-id"), mode: "Espèces" }, "Marqué payé en espèces");
    case "prod-ok": { var pid0 = t.getAttribute("data-id"), lg = []; document.querySelectorAll('[data-pl]').forEach(function (e) { if (e.getAttribute("data-pl") === pid0) lg.push({ produitId: e.getAttribute("data-pid"), qte: Number(e.value) || 0 }); }); return envoyer("valider_production", { id: pid0, lignes: lg, cout: val("pc-" + pid0) }, "Production validée : le stock est mis à jour"); }
    case "prod-non": return envoyer("production_refuser", { id: t.getAttribute("data-id") }, "Production refusée");
    case "packs-calc": { var cx = t.getAttribute("data-ctx"), zone = document.getElementById("pk-res-" + cx), pkl = packsDe(cx); if (!pkl.length) { zone.innerHTML = '<p class="gris">Entrez au moins un pack.</p>'; return; } var jrP = cx === "so" ? E.soirDate : ((v0Compt(cx) || {}).date || E.soirDate); zone.innerHTML = "<p>Calcul…</p>"; return appel("packs_apercu", { date: jrP, items: restantsDe(cx), packs: pkl }).then(function (d) { zone.innerHTML = rendreApercuPacks(d.apercu); }).catch(function (e) { zone.innerHTML = '<p class="neg">' + esc(e.message) + '</p>'; }); }
    case "compt-ok": { var cid0 = t.getAttribute("data-id"), its = []; document.querySelectorAll('[data-cl]').forEach(function (e) { if (e.getAttribute("data-cl") === cid0) its.push({ produitId: e.getAttribute("data-pid"), restant: e.value }); }); return envoyer("valider_comptage", { id: cid0, items: its, packs: packsDe(cid0) }, "Comptage validé"); }
    case "compt-non": return envoyer("proposition_supprimer", { id: t.getAttribute("data-id") }, "Comptage refusé");
    case "encaisse": { var ci = +t.getAttribute("data-i"), lst = (E.vue.bilan.creances || []).filter(function (c) { return c.reste > 0 && (!t.getAttribute("data-vid") || c.id === E.fiche); }), cc = lst[ci]; if (!cc) return; var mt = Number(val("enc-" + ci)) || 0; if (mt < 1) return alert("Entrez le montant rendu."); return envoyer("encaisser", { deType: cc.type, deId: cc.id, deNom: cc.nom, montant: mt, date: jourJ(0) }, "Argent noté : la caisse monte"); }
    case "ec-ok": return envoyer("ecart_decider", { id: t.getAttribute("data-id"), decision: "accepter" }, "Écart accepté");
    case "ec-cor": { var cm = prompt("Argent réellement compté (F) :"); if (cm === null) return; var cmn = Number(String(cm).replace(/\s/g, "")); if (!(cmn >= 0)) return alert("Montant invalide."); return envoyer("ecart_decider", { id: t.getAttribute("data-id"), decision: "corriger", compte: cmn }, "Comptage corrigé"); }
    case "ec-sup": if (!confirm("Supprimer ce comptage d'espèces ?")) return; return envoyer("ecart_decider", { id: t.getAttribute("data-id"), decision: "supprimer" }, "Comptage supprimé");
    case "rm-ok": return envoyer("remise_decider", { id: t.getAttribute("data-id"), decision: "recu" }, "Argent confirmé");
    case "rm-non": return envoyer("remise_decider", { id: t.getAttribute("data-id"), decision: "refuse" }, "Marqué : pas reçu");
    case "rm-sup": if (!confirm("Supprimer cette remise ?")) return; return envoyer("remise_decider", { id: t.getAttribute("data-id"), decision: "supprimer" }, "Remise supprimée");
    case "rm-add": { var rmt = Number(val("rm-mt")) || 0; if (rmt < 1) return alert("Entrez le montant."); return envoyer("remise_ajouter", { vid: t.getAttribute("data-vid"), montant: rmt, mode: val("rm-mode"), date: jourJ(0) }, "Argent noté"); }
    case "enc-sup": return envoyer("encaissement_supprimer", { id: t.getAttribute("data-id") }, "Paiement annulé");
    case "pai-ok": return envoyer("paiement_decider", { id: t.getAttribute("data-id"), decision: "recu" }, "Paiement confirmé");
    case "pai-non": return envoyer("paiement_decider", { id: t.getAttribute("data-id"), decision: "non" }, "Noté : le livreur doit remettre les espèces");
    case "dem-non": return envoyer("demande_decider", { id: t.getAttribute("data-id"), decision: "refuser" }, "Demande refusée");
    case "supprimer-recu":
      if (!confirm("Supprimer ce reçu et toutes ses ventes ? Les chiffres et le stock seront recalculés.")) return;
      return envoyer("supprimer_recu", { id: t.getAttribute("data-id") }, "Reçu supprimé", function () { E.soir = null; });
    case "rapport-wa": return rapportWA();
    case "rapport-pdf": return rapportPdf();
    case "sauvegarder": A.toast("Préparation de la sauvegarde…", "ok"); return appel("sauvegarde").then(function (r) {
      E.sauv = { nom: "sauvegarde-noogo-" + jourJ(0) + ".json", txt: JSON.stringify(r, null, 1) }; rendre();
    }).catch(function (e) { A.toast(e.message || "Sauvegarde impossible", "err"); });
    case "sauv-partager": if (!E.sauv) return;
      try {
        var fs = new File([E.sauv.txt], E.sauv.nom, { type: "application/json" });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [fs] })) return navigator.share({ files: [fs], title: "Sauvegarde Noogó" }).then(function () { try { localStorage.setItem("noogo_sauv", jourJ(0)); } catch (e) {} A.toast("Sauvegarde envoyée.", "ok"); rendre(); }).catch(function (e) { if (e && e.name !== "AbortError") A.toast("Le partage a échoué. Essayez « Télécharger » ou « Copier ».", "err"); });
      } catch (e) {}
      return A.toast("Le partage de fichier n'est pas possible sur ce téléphone. Utilisez « Télécharger » ou « Copier ».", "err");
    case "sauv-telecharger": if (!E.sauv) return;
      try {
        var u = URL.createObjectURL(new Blob([E.sauv.txt], { type: "application/json" })), a = document.createElement("a");
        a.href = u; a.download = E.sauv.nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 20000);
        try { localStorage.setItem("noogo_sauv", jourJ(0)); } catch (e) {}
        A.toast("Téléchargement lancé. Regardez dans « Téléchargements » de votre téléphone.", "ok"); return rendre();
      } catch (e) { return A.toast("Téléchargement impossible. Utilisez « Copier ».", "err"); }
    case "sauv-copier": if (!E.sauv) return;
      var okc = function () { try { localStorage.setItem("noogo_sauv", jourJ(0)); } catch (e) {} A.toast("Texte copié. Collez-le dans une note ou un message pour vous-même.", "ok"); rendre(); };
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(E.sauv.txt).then(okc, function () { window.prompt("Copiez ce texte :", E.sauv.txt.slice(0, 2000)); });
      return window.prompt("Copiez ce texte :", E.sauv.txt.slice(0, 2000));
    case "sauv-fin": E.sauv = null; return rendre();
    case "classeur": return classeurComplet();
    case "rapport-cloture": return rapportCloture();
    case "cloturer": if (val("cl-c") === "") return A.toast("Écrivez les espèces comptées dans la caisse.", "err"); return envoyer("cloture", { date: val("cl-d"), compte: val("cl-c"), fond: val("cl-f"), note: val("cl-n") }, "Journée clôturée");
    case "rapport-complet": return rapportComplet();
    case "sous": E.sous = v; E.ouvert = null; E.saisie = null; E.plus = null; E.fiche = null; return rendre();
    case "periode": E.periode = v; if (v === "perso") { E.du = E.du || jourJ(-30); E.au = E.au || jourJ(0); } return rafraichir();
    case "ouvrir": E.ouvert = E.ouvert === v ? null : v; if (v === "lot") E.nbLignesLot = 1; return rendre();
    case "fermer": E.ouvert = null; return rendre();
    case "ligne-lot": E.nbLignesLot++; var prev = { d: val("fl-d"), n: val("fl-n"), c: val("fl-c"), p: [].map.call(document.querySelectorAll(".fl-p"), function (e) { return e.value; }), q: [].map.call(document.querySelectorAll(".fl-q"), function (e) { return e.value; }) }; rendre();
      $("fl-d").value = prev.d; $("fl-n").value = prev.n; $("fl-c").value = prev.c; document.querySelectorAll(".fl-p").forEach(function (e, i) { if (prev.p[i]) e.value = prev.p[i]; }); document.querySelectorAll(".fl-q").forEach(function (e, i) { if (prev.q[i]) e.value = prev.q[i]; }); return;
    case "enregistrer-vente": if (!val("fv-pv")) return A.toast("Choisissez le point de vente.", "err"); return envoyer("ajouter_vente", { date: val("fv-d"), produitId: val("fv-p"), qte: val("fv-q"), pointVente: val("fv-pv"), prix: val("fv-px"), remise: val("fv-r") }, "Vente enregistrée");
    case "enregistrer-perte": return envoyer("ajouter_perte", { date: val("fp-d"), produitId: val("fp-p"), qte: val("fp-q"), type: val("fp-t") }, "Perte enregistrée");
    case "enregistrer-depense": return envoyer("ajouter_depense", { date: val("fd-d"), categorie: val("fd-c"), description: val("fd-t"), montant: val("fd-m"), mode: val("fd-mode") }, "Dépense enregistrée");
    case "enregistrer-lot":
      var lignes = [].map.call(document.querySelectorAll(".fl-p"), function (e, i) { return { produitId: e.value, qte: document.querySelectorAll(".fl-q")[i].value }; });
      return envoyer("ajouter_lot", { date: val("fl-d"), nom: val("fl-n"), cout: val("fl-c"), lignes: lignes, moment: val("fl-m") }, "Production enregistrée");
    case "enregistrer-soir":
      var items = [].map.call(document.querySelectorAll("input.reste"), function (e) { return { produitId: e.getAttribute("data-pid"), restant: e.value }; });
      E.soirResume = true;
      if (!val("so-pv")) return A.toast("Choisissez le point de vente.", "err");
      return charge("comptage", { date: E.soirDate, pointVente: val("so-pv"), items: items, packs: packsDe("so"), du: E.soirDate, au: E.soirDate }).then(function () { E.soir = null; ok("Comptage enregistré"); chargerSoir(); }).catch(function () {});
    case "supprimer":
      if (!confirm("Supprimer cette ligne ? Les chiffres seront recalculés.")) return;
      return envoyer("supprimer", { type: t.getAttribute("data-t"), id: t.getAttribute("data-id") }, "Supprimé", function () { E.soir = null; });
    case "retirer-interne": var c = paramsLus(); c.internes.splice(+t.getAttribute("data-i"), 1); return envoyer("config", { config: c }, "Réglages enregistrés");
    case "depart-ouvrir": E.depart = !E.depart; return rendre();
    case "depart-valider":
      if (val("nd-conf").trim().toUpperCase() !== "ZERO") { A.toast("Tapez le mot ZERO pour confirmer", "err"); return; }
      var itemsND = [].map.call(document.querySelectorAll("[data-nd-q]"), function (e) {
        var id = e.getAttribute("data-nd-q"), c = document.querySelector('[data-nd-c="' + id + '"]');
        return { produitId: id, qte: e.value, coutUnitaire: c ? c.value : 0 };
      });
      var caisseND = val("nd-caisse");
      return appel("sauvegarde").then(function (s) {
        var u = URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: "application/json" })), a = document.createElement("a");
        a.href = u; a.download = "sauvegarde-suivi-noogo-" + jourJ(0) + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3000);
        if (!confirm("Sauvegarde téléchargée. Tout effacer maintenant et repartir de zéro avec la caisse de " + caisseND + " F ?")) throw Object.assign(new Error("Annulé"), { silencieux: true });
        return charge("nouveau_depart", { date: val("nd-date") || jourJ(0), caisse: caisseND, items: itemsND });
      }).then(function () { E.depart = false; E.ouvert = null; E.soir = null; ok("Nouveau départ fait : tout repart de zéro"); rendre(); }).catch(function (e) { if (!e.silencieux) A.toast(e.message, "err"); });
    case "cf-modele": $("pa-cf").value = "Salaire 1 : 35000\nSalaire 2 : 60000\nCourant : 30000\nLoyer : 20000\nWifi : 15000\nEau : 5000\nImpôt : 5000"; if (!val("pa-cfd")) $("pa-cfd").value = E.vue.config.depuis || jourJ(0); return;
    case "ecart-ok": return envoyer("ajust_ok", { cle: t.getAttribute("data-cle") }, "C'est noté, plus d'alerte pour celui-ci");
    case "ecart-tous": return envoyer("ajust_ok", { tous: true }, "Tous les écarts sont acceptés");
    case "ecart-direct": return envoyer("ajouter_lot", { date: t.getAttribute("data-d"), nom: "Production oubliée", cout: t.getAttribute("data-c") || 0, lignes: [{ produitId: t.getAttribute("data-p"), qte: +t.getAttribute("data-q") }], moment: "avant" }, "Production notée : l'écart est corrigé");
    case "ecart-prod": E.sous = "ajout"; E.plus = null; E.saisie = "production"; E.ouvert = "lot"; E.nbLignesLot = 1; rendre(); window.scrollTo(0, 0);
      var dP = t.getAttribute("data-d"), pP = t.getAttribute("data-p"), qP = t.getAttribute("data-q");
      setTimeout(function () { var d1 = $("fl-d"), p1 = document.querySelector(".fl-p"), q1 = document.querySelector(".fl-q"); if (d1) d1.value = dP; if (p1) p1.value = pP; if (q1) q1.value = qP; A.toast("Complétez le coût du lot puis enregistrez.", "ok"); }, 80);
      return;
    case "pub-copier": var lk = t.getAttribute("data-v"); try { navigator.clipboard.writeText(lk).then(function () { A.toast("Lien copié", "ok"); }, function () { window.prompt("Copiez :", lk); }); } catch (e) { window.prompt("Copiez :", lk); } return;
    case "pub-seuil": var cp = JSON.parse(JSON.stringify(E.vue.config)); cp.pubMaxPct = Number(val("pb-pct")) || 0; return envoyer("config", { config: cp }, "Seuil enregistré");
    case "arg-ouvrir": E.arg = E.arg || {}; E.arg.ouvert = t.getAttribute("data-v"); E.arg.montant = Number(t.getAttribute("data-m")) || ""; E.sous = "argent"; rendre(); window.scrollTo(0, 0); return;
    case "arg-nom": $("ag-t").value = t.getAttribute("data-v"); return;
    case "arg-plustard": try { localStorage.setItem("noogo_pt_" + t.getAttribute("data-v"), jourJ(0)); } catch (e) {} return rendre();
    case "arg-fermer": E.arg.ouvert = null; return rendre();
    case "arg-enregistrer": var TA = TYPES_ARGENT[t.getAttribute("data-v")]; return envoyer("ajouter_depense", { date: val("ag-d"), categorie: TA.cat, description: val("ag-t"), montant: val("ag-m"), mode: val("ag-mode"), note: ($("ag-hc") && $("ag-hc").checked) ? "hors caisse" : "" }, TA.titre + " enregistré", function () { E.arg.ouvert = null; });
    case "pr-nouveau": E.pr = E.pr || {}; E.pr.edit = "new"; return rendre();
    case "pr-modifier": E.pr = E.pr || {}; E.pr.edit = t.getAttribute("data-id"); return rendre();
    case "pr-fermer": E.pr.edit = null; return rendre();
    case "pr-filtre": E.pr.filtre = t.getAttribute("data-v"); return rendre();
    case "pr-enregistrer": return envoyer("prospect_save", { id: t.getAttribute("data-id") || "", nom: val("pr-nom"), type: val("pr-type"), statut: val("pr-stat"), contact: val("pr-contact"), tel: val("pr-tel"), prochaine: val("pr-pro"), mensuel: Number(val("pr-men")) || 0, recurrent: !!($("pr-rec") && $("pr-rec").checked), note: val("pr-note") }, "Prospect enregistré", function () { E.pr.edit = null; });
    case "ob-enregistrer": var co = JSON.parse(JSON.stringify(E.vue.config)); co.objectifNet = Number(val("ob-net")) || 0; co.objectifDu = val("ob-du"); co.objectifAu = val("ob-au"); return envoyer("config", { config: co }, "Objectif enregistré");
    case "enregistrer-params": return envoyer("config", { config: paramsLus() }, "Réglages enregistrés");
    case "importer":
      if (!confirm("Reprendre l'historique du 03 au 08 octobre depuis votre ancien classeur ?")) return;
      return envoyer("importer_historique", {}, "Historique repris : consultez le Résumé");
    case "export":
      return appel("export").then(function (d) {
        if (v === "ventes") partager("noogo-ventes.csv", csv(d.ventes, [["date", "Date"], ["nom", "Produit"], ["qte", "Quantité"], ["montant", "Chiffre d'affaires (F)"], ["cout", "Coût (F)"], ["canal", "Point de vente"], ["source", "Origine"]]), "text/csv;charset=utf-8");
        if (v === "depenses") partager("noogo-depenses.csv", csv(d.depenses, [["date", "Date"], ["categorie", "Catégorie"], ["description", "Description"], ["montant", "Montant (F)"], ["mode", "Paiement"]]), "text/csv;charset=utf-8");
        if (v === "stock") partager("noogo-stock.csv", csv(d.stock, [["nom", "Produit"], ["theorique", "Stock"], ["coutMoyen", "Coût moyen (F)"], ["valeur", "Valeur (F)"]]), "text/csv;charset=utf-8");
      }).catch(function (e) { if (!e.silencieux) A.toast(e.message, "err"); });
  }
}
function change(ev) {
  var t = ev.target;
  if (t.id === "so-date") { E.soirDate = t.value || jourJ(0); E.soir = null; E.soirResume = false; rendre(); }
  if (t.id === "fl-d" && $("fl-m-box") && E.vue) { $("fl-m-box").style.display = (E.vue.comptages || []).some(function (c) { return c.date === t.value; }) ? "" : "none"; }
  if (t.id === "su-du" || t.id === "su-au") {
    E.du = val("su-du") || E.du; E.au = val("su-au") || E.au;
    if (E.du && E.au && E.du > E.au) return A.toast("La date de début doit être avant la date de fin.", "err");
    return rafraichir();
  }
  if (t.id === "cl-d") { E.jourCloture = t.value || ""; return charge("lire").catch(function () {}); }
  if (t.id === "fv-p") { var o = t.options[t.selectedIndex]; if ($("fv-px")) $("fv-px").placeholder = "Prix du site : " + (o ? o.getAttribute("data-prix") : ""); }
}

window.SuiviUI = { ouvrir: ouvrir };
/* Pour le bouton « retour » du téléphone (voir admin.html) : lire et rétablir l'écran où l'on se trouve dans le Suivi */
window.NOOGO_SUIVI_NAV = {
  get: function () { return { sous: E.sous, plus: E.plus || null, saisie: E.saisie || null, ouvert: E.ouvert || null, fiche: E.fiche || null, arg: (E.arg && E.arg.ouvert) || null, pr: (E.pr && E.pr.edit) || null }; },
  set: function (n) { if (!n || !E.vue) return; E.sous = n.sous || "resume"; E.plus = n.plus || null; E.saisie = n.saisie || null; E.ouvert = n.ouvert || null; E.fiche = n.fiche || null; if (E.arg) E.arg.ouvert = n.arg || null; if (E.pr) E.pr.edit = n.pr || null; rendre(); window.scrollTo(0, 0); }
};
})();
