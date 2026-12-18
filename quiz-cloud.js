// quiz-cloud.js
const ENDPOINT_URL = "INCOLLA_QUI_IL_TUO_URL_APPS_SCRIPT";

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
