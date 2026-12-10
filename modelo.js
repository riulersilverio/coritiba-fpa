// Mesma lógica da planilha Coritiba_FPA_Orcamento_2027.xlsx (aba Orcamento_2027). R$ milhões.
const COMUM = {
  cambio: 5.25, pool: 1700, pctA: 0.85, nffu: 11, pig: 0.45, pde: 0.30, pau: 0.25, inv: 0.20,
  topo: 0.13, passo: 0.0045, sfix: 0.30, svit: 0.125, cmv: 0.55, mens: 72, outr: 5,
  tef: 0.05, taxa: 0.015, meses: 13, enc: 0.10, rj: 34, fin: -6,
};
const CENARIOS = {
  base: { nome: "Base", pos: 12, pontos: 50, sau: 0.07, cdb: 6, snv: 3, smm: 0.5, jogos: 30, pub: 24000, avul: 0.25, tkt: 45, pcap: 19,
    soc: 38000, pat: 30, patr: 11, atl: 40, folha: 9.0, ofut: 0.20, base: 18, ga: 78, amo: 15, capex: 20 },
  otim: { nome: "Otimista", pos: 7, pontos: 58, sau: 0.08, cdb: 12, snv: 4, smm: 1.3, jogos: 32, pub: 27000, avul: 0.28, tkt: 50, pcap: 21,
    soc: 45000, pat: 38, patr: 12, atl: 70, folha: 10.5, ofut: 0.22, base: 20, ga: 80, amo: 20, capex: 35 },
  pess: { nome: "Pessimista", pos: 16, pontos: 40, sau: 0.06, cdb: 3, snv: 1, smm: 0, jogos: 28, pub: 20000, avul: 0.22, tkt: 40, pcap: 16,
    soc: 32000, pat: 24, patr: 10, atl: 20, folha: 8.0, ofut: 0.18, base: 16, ga: 72, amo: 12, capex: 10 },
};

// Forecast de fechamento 2026 (aba Forecast_2026): pessimista / provável / otimista
const F26 = {
  pess: { pos: 13, nffu: 10, sau: 0.055, cdb: 2.5, sfix: 0, svit: 0, snv: 0, smm: 0, jogos: 26, pub: 22000, avul: 0.25, tkt: 40, pcap: 17,
    soc: 28000, pat: 22, patr: 10, atl: 8, outr: 4, folha: 8.5, ofut: 0.22, resc: 4.5, base: 19, ga: 84, amo: 18, fin: -8, capex: 35 },
  prov: { pos: 13, nffu: 10, sau: 0.065, cdb: 3.0, sfix: 0, svit: 0, snv: 0, smm: 0, jogos: 26, pub: 23500, avul: 0.25, tkt: 45, pcap: 19,
    soc: 34000, pat: 26, patr: 11, atl: 15, outr: 5, folha: 8.0, ofut: 0.20, resc: 3.0, base: 18, ga: 80, amo: 15, fin: -6, capex: 28 },
  otim: { pos: 13, nffu: 10, sau: 0.075, cdb: 3.5, sfix: 0, svit: 0, snv: 0, smm: 0, jogos: 26, pub: 24500, avul: 0.25, tkt: 50, pcap: 21,
    soc: 40000, pat: 30, patr: 12, atl: 25, outr: 6, folha: 7.5, ofut: 0.18, resc: 1.5, base: 17, ga: 76, amo: 12, fin: -4, capex: 20 },
};
function premissas26(c) { return Object.assign({}, COMUM, F26[c]); }

function premissas(cen, ajustes = {}) {
  return Object.assign({}, COMUM, CENARIOS[cen], ajustes);
}

function calcular(p) {
  const sde = Math.max(0, p.topo - (p.pos - 1) * p.passo);
  const r = {};
  r.tv = p.pool * p.pctA * (p.pig / p.nffu + p.pde * sde + p.pau * p.sau) * (1 - p.inv);
  r.cdb = p.cdb;
  r.sula = (p.sfix + p.svit * p.snv + p.smm) * p.cambio;
  r.bil = p.jogos * p.pub * p.avul * p.tkt / 1e6;
  r.soc = p.soc * p.mens * 12 / 1e6;
  r.pat = p.pat;
  r.patr = p.patr;
  r.ab = p.jogos * p.pub * p.pcap / 1e6;
  r.atl = p.atl;
  r.outr = p.outr;
  r.bruta = r.tv + r.cdb + r.sula + r.bil + r.soc + r.pat + r.patr + r.ab + r.atl + r.outr;
  r.tef = -(r.bruta - r.atl) * p.tef;
  r.taxa = -r.bruta * p.taxa;
  r.liq = r.bruta + r.tef + r.taxa;
  r.fol = -p.folha * p.meses * (1 + p.enc);
  r.ofu = r.fol * p.ofut;
  r.bas = -p.base;
  r.cmv = -r.ab * p.cmv;
  r.resc = -(p.resc || 0);
  r.cfut = r.fol + r.ofu + r.resc + r.bas + r.cmv;
  r.ga = -p.ga;
  r.ebitda = r.liq + r.cfut + r.ga;
  r.amo = -p.amo;
  r.rj = -p.rj;
  r.fin = p.fin;
  r.res = r.ebitda + r.amo + r.rj + r.fin;
  r.rrec = r.bruta - r.atl;
  r.kfol = -r.fol / r.rrec;
  r.be = r.atl - r.res / (1 - p.taxa);
  r.gco = r.res - r.amo - p.capex;
  r.aporte = Math.max(0, -r.gco);
  // quanto custa, por ano, R$ 1 mi a mais de folha mensal (com encargos e custos ligados à folha)
  r.custoFolha1 = p.meses * (1 + p.enc) * (1 + p.ofut);
  return r;
}

// Teto de folha mensal para o aporte caber no limite (mantidas as outras premissas)
function tetoFolha(p, limite) {
  const r = calcular(p);
  return p.folha - (r.aporte - limite) / r.custoFolha1;
}
// Venda de atletas para o aporte caber no limite (mantida a folha)
function vendaParaLimite(p, limite) {
  const r = calcular(p);
  return p.atl + (r.aporte - limite) / (1 - p.taxa);
}

if (typeof module !== "undefined") module.exports = { COMUM, CENARIOS, F26, premissas26, premissas, calcular, tetoFolha, vendaParaLimite };
