// quiz-cloud.js
const ENDPOINT_URL = "https://script.google.com/macros/s/AKfycbxfGwFqNVBOZepwXxdX9B97JMH5AxPM7t7RYWOd5nEo2UV8x8qhlpHA84E-6P9jMo0A/exec";
let graficoInstance = null;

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

  await fetch(ENDPOINT_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
}

export async function caricaRisposteCloud() {
  const res = await fetch(ENDPOINT_URL);
  if (!res.ok) throw new Error("Impossibile leggere i dati dal foglio");
  const json = await res.json();
  return (json.records || []).map((r) => ({
    answers: {
      metodo_principale: r.metodo_principale,
      frequenza_online: r.frequenza_online,
      vantaggi: r.vantaggi ? String(r.vantaggi).split("|").filter(Boolean) : [],
      rischi: r.rischi ? String(r.rischi).split("|").filter(Boolean) : [],
      fiducia: r.fiducia,
      bnpl: r.bnpl,
      phishing: r.phishing,
      sicurezza: r.sicurezza ? String(r.sicurezza).split("|").filter(Boolean) : [],
      contante: r.contante
    },
    commento: r.commento || ""
  }));
}

export async function disegnaGraficoGenerale(canvasId = "graficoGenerale") {
  const risposte = await caricaRisposteCloud();
  const conteggi = { carta: 0, wallet: 0, contanti: 0 };

  risposte.forEach((r) => {
    const m = r.answers.metodo_principale;
    if (m && conteggi.hasOwnProperty(m)) conteggi[m]++;
  });

  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  if (graficoInstance) graficoInstance.destroy();

  graficoInstance = new Chart(canvas.getContext("2d"), {
    type: "bar",
    data: {
      labels: ["Carta fisica", "Smartphone/Wallet", "Contanti"],
      datasets: [{
        label: `Risposte totali: ${risposte.length}`,
        data: [conteggi.carta, conteggi.wallet, conteggi.contanti],
        backgroundColor: ["#3b82f6", "#10b981", "#f59e0b"]
      }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });
}
