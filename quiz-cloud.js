// quiz-cloud.js
const ENDPOINT_URL = "https://script.google.com/macros/s/AKfycbxfGwFqNVBOZepwXxdX9B97JMH5AxPM7t7RYWOd5nEo2UV8x8qhlpHA84E-6P9jMo0A/exec";
export const API_URL = ENDPOINT_URL;

const FALLBACK_STORAGE_KEY = "questionario_pagamenti_2026_fallback";
const LOCAL_STORAGE_KEY = "questionario_pagamenti_2026_locale";
const RESET_FLAG_KEY = "questionario_pagamenti_2026_reset_ts";

let graficoInstance = null;

export const SCHEMA_DOMANDE = {
  metodo_principale: {
    titolo: "1. Metodo di pagamento principale",
    tipo: "singola",
    opzioni: {
      carta: "Carta fisica",
      wallet: "Smartphone / Wallet",
      contanti: "Contanti"
    }
  },
  frequenza_online: {
    titolo: "2. Frequenza acquisti online",
    tipo: "singola",
    opzioni: {
      spesso: "Più volte/sett.",
      media: "Qualche volta/mese",
      raramente: "Raramente",
      mai: "Mai"
    }
  },
  vantaggi: {
    titolo: "3. Vantaggi apprezzati",
    tipo: "multipla",
    opzioni: {
      velocita: "Velocità e comodità",
      tracciabilita: "Controllo spese",
      furto_contante: "Meno contante",
      viaggi: "Viaggi e online"
    }
  },
  rischi: {
    titolo: "4. Rischi che preoccupano",
    tipo: "multipla",
    opzioni: {
      truffe: "Truffe / phishing",
      spese_impulso: "Spese d'impulso",
      disservizi: "Blocco rete / POS",
      privacy: "Privacy dei dati"
    }
  },
  fiducia: {
    titolo: "5. Sicurezza nel pagare online",
    tipo: "singola",
    opzioni: {
      molto: "Molto sicuro",
      abbastanza: "Abbastanza sicuro",
      poco: "Poco sicuro",
      per_nulla: "Per nulla sicuro"
    }
  },
  bnpl: {
    titolo: "6. Buy Now Pay Later",
    tipo: "singola",
    opzioni: {
      si_spesso: "Sì, spesso",
      si_volte: "Sì, qualche volta",
      no: "No, mai"
    }
  },
  phishing: {
    titolo: "7. Esperienze di phishing",
    tipo: "singola",
    opzioni: {
      si_riconosciuto: "Riconosciuto",
      si_caduto: "Rischio / caduto",
      no: "Mai"
    }
  },
  sicurezza: {
    titolo: "8. Misure di sicurezza usate",
    tipo: "multipla",
    opzioni: {
      notifiche: "Notifiche app",
      carta_dedicata: "Carta dedicata",
      controllo_url: "Controllo link",
      nessuna: "Nessuna"
    }
  },
  contante: {
    titolo: "9. Futuro del contante",
    tipo: "singola",
    opzioni: {
      si: "Solo digitale",
      no_riserva: "Tenere riserva",
      indifferente: "Indifferente"
    }
  },
  commento_stats: {
    titolo: "10. Risposte aperte compilate vs vuote",
    tipo: "commento",
    opzioni: {
      compilato: "Con consiglio",
      vuoto: "Vuoto"
    }
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function splitMulti(val) {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (!val) return [];
  return String(val).split("|").map((v) => v.trim()).filter(Boolean);
}

function normalizzaRecord(r) {
  return {
    answers: {
      metodo_principale: r.metodo_principale || "",
      frequenza_online: r.frequenza_online || "",
      vantaggi: splitMulti(r.vantaggi),
      rischi: splitMulti(r.rischi),
      fiducia: r.fiducia || "",
      bnpl: r.bnpl || "",
      phishing: r.phishing || "",
      sicurezza: splitMulti(r.sicurezza),
      contante: r.contante || ""
    },
    commento: (r.commento || "").toString().trim()
  };
}

function leggiFallbackLocale() {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizzaRecord) : [];
  } catch {
    return [];
  }
}

function salvaFallbackLocale(payload) {
  try {
    const attuali = leggiFallbackLocale().map((item) => ({
      ...item.answers,
      commento: item.commento
    }));
    attuali.push(payload);
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(attuali));
  } catch {
    // Ignora eventuali limiti di storage
  }
}

function pulisciStorageLocale() {
  try {
    localStorage.removeItem(FALLBACK_STORAGE_KEY);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignora eventuali limiti di storage
  }
}

function segnaResetInCorso() {
  try {
    sessionStorage.setItem(RESET_FLAG_KEY, String(Date.now()));
  } catch {
    // Ignora eventuali limiti di storage
  }
}

function resetRecenteAttivo() {
  try {
    const raw = sessionStorage.getItem(RESET_FLAG_KEY);
    if (!raw) return false;
    const elapsed = Date.now() - Number(raw);
    if (elapsed < 15000) return true; // finestra di grazia per eventuale cache GET
    sessionStorage.removeItem(RESET_FLAG_KEY);
    return false;
  } catch {
    return false;
  }
}

export async function inviaRispostaCloud(formElement) {
  const fd = new FormData(formElement);
  const payload = {
    metodo_principale: fd.get("metodo_principale") || "",
    frequenza_online: fd.get("frequenza_online") || "",
    vantaggi: fd.getAll("vantaggi"),
    rischi: fd.getAll("rischi"),
    fiducia: fd.get("fiducia") || "",
    bnpl: fd.get("bnpl") || "",
    phishing: fd.get("phishing") || "",
    sicurezza: fd.getAll("sicurezza"),
    contante: fd.get("contante") || "",
    commento: (fd.get("commento") || "").toString().trim()
  };

  try {
    sessionStorage.removeItem(RESET_FLAG_KEY);
  } catch {
    // Ignora
  }

  salvaFallbackLocale(payload);

  await fetch(ENDPOINT_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
}

export async function resetRisposteCloud() {
  pulisciStorageLocale();
  segnaResetInCorso();

  await fetch(ENDPOINT_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action: "reset" })
  });

  await sleep(2500);
}

export async function caricaRisposteCloud() {
  try {
    const url = `${ENDPOINT_URL}?_=${Date.now()}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Impossibile leggere i dati dal foglio");
    const json = await res.json();
    const rawRecords = Array.isArray(json)
      ? json
      : Array.isArray(json.records)
        ? json.records
        : Array.isArray(json.data)
          ? json.data
          : [];

    const records = rawRecords.map(normalizzaRecord);
    if (records.length > 0) {
      // Se avevamo appena resettato e il GET è ancora in cache vecchia, non mostrare il fallback
      return records;
    }

    try {
      sessionStorage.removeItem(RESET_FLAG_KEY);
    } catch {
      // Ignora
    }
    return [];
  } catch (err) {
    console.warn("Lettura cloud non disponibile, uso fallback locale:", err);
    if (resetRecenteAttivo()) return [];
    return leggiFallbackLocale();
  }
}

function calcolaSerieDomanda(risposte, chiaveDomanda = "metodo_principale") {
  if (chiaveDomanda === "tutte") {
    const labels = Object.values(SCHEMA_DOMANDE).map((d) => d.titolo);
    const values = Object.entries(SCHEMA_DOMANDE).map(([k, meta]) => {
      if (meta.tipo === "multipla") {
        return risposte.reduce((acc, r) => acc + (r.answers[k]?.length || 0), 0);
      }
      if (meta.tipo === "commento") {
        return risposte.reduce((acc, r) => acc + (r.commento ? 1 : 0), 0);
      }
      return risposte.reduce((acc, r) => acc + (r.answers[k] ? 1 : 0), 0);
    });
    return {
      titolo: "Tutte le 10 domande (totale risposte / selezioni)",
      labels,
      values
    };
  }

  const meta = SCHEMA_DOMANDE[chiaveDomanda] || SCHEMA_DOMANDE.metodo_principale;
  const chiavi = Object.keys(meta.opzioni);
  const labels = Object.values(meta.opzioni);
  const conteggi = Object.fromEntries(chiavi.map((k) => [k, 0]));

  for (const r of risposte) {
    if (meta.tipo === "multipla") {
      for (const sel of (r.answers[chiaveDomanda] || [])) {
        if (sel in conteggi) conteggi[sel] += 1;
      }
    } else if (meta.tipo === "commento") {
      if (r.commento) conteggi.compilato += 1;
      else conteggi.vuoto += 1;
    } else {
      const val = r.answers[chiaveDomanda];
      if (val && val in conteggi) conteggi[val] += 1;
    }
  }

  return {
    titolo: meta.titolo,
    labels,
    values: chiavi.map((k) => conteggi[k])
  };
}

export async function disegnaGraficoGenerale(
  canvasId = "graficoGenerale",
  chiaveDomanda = "metodo_principale",
  ui = {}
) {
  const risposte = await caricaRisposteCloud();
  const serie = calcolaSerieDomanda(risposte, chiaveDomanda);

  if (ui.descrizioneEl) ui.descrizioneEl.textContent = `${serie.titolo}:`;
  if (ui.totaleEl) ui.totaleEl.textContent = `Questionari considerati: ${risposte.length}`;

  if (ui.commentiBox && ui.listaCommenti) {
    const ultimi = risposte.map((r) => r.commento).filter(Boolean).slice(-5).reverse();
    if (ultimi.length === 0) {
      ui.commentiBox.hidden = true;
    } else {
      ui.listaCommenti.innerHTML = "";
      for (const c of ultimi) {
        const li = document.createElement("li");
        li.textContent = c;
        ui.listaCommenti.appendChild(li);
      }
      ui.commentiBox.hidden = false;
    }
  }

  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof Chart === "undefined") return risposte;
  if (graficoInstance) graficoInstance.destroy();

  const palette = [
    "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
    "#8b5cf6", "#06b6d4", "#f97316", "#6366f1"
  ];

  graficoInstance = new Chart(canvas.getContext("2d"), {
    type: "bar",
    data: {
      labels: serie.labels,
      datasets: [{
        label: `Risposte totali: ${risposte.length}`,
        data: serie.values,
        backgroundColor: serie.labels.map((_, i) => palette[i % palette.length]),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 } }
      }
    }
  });

  return risposte;
}
