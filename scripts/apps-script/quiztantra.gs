// Run once in the private Apps Script editor. Never store the key in source.
function initializeMail() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty("QT_MAIL_KEY")) {
    p.setProperty(
      "QT_MAIL_KEY",
      (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""),
    );
  }
  MailApp.getRemainingDailyQuota();
}

function doPost(e) {
  const reply = (ok) =>
    ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(
      ContentService.MimeType.JSON,
    );
  try {
    if (e.postData.contents.length > 6000) return reply(false);
    const { timestamp, nonce, payload, signature } = JSON.parse(
      e.postData.contents,
    );
    const now = Math.floor(Date.now() / 1000);
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty("QT_MAIL_KEY");
    if (
      !key ||
      !Number.isInteger(timestamp) ||
      Math.abs(timestamp - now) > 90 ||
      typeof nonce !== "string" ||
      !/^[a-f0-9-]{36}$/.test(nonce) ||
      typeof payload !== "string" ||
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/.test(signature)
    )
      return reply(false);
    const expected = Utilities.computeHmacSha256Signature(
      "v1." + timestamp + "." + nonce + "." + payload,
      key,
      Utilities.Charset.UTF_8,
    )
      .map((b) => ("0" + (b & 255).toString(16)).slice(-2))
      .join("");
    let diff = 0;
    for (let i = 0; i < 64; i++)
      diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    if (diff) return reply(false);
    if (payload === "check-mail")
      return reply(MailApp.getRemainingDailyQuota() > 5);
    const { to, subject, text } = JSON.parse(payload);
    if (
      typeof to !== "string" ||
      !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(to) ||
      ![
        "Verify your QuizTantra email",
        "Reset your QuizTantra password",
        "QuizTantra security notice",
      ].includes(subject) ||
      typeof text !== "string" ||
      text.length > 1200
    )
      return reply(false);
    const notice = subject === "QuizTantra security notice";
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return reply(false);
    try {
      const used = JSON.parse(props.getProperty("QT_NONCES") || "{}");
      for (const id in used) if (used[id] < now) delete used[id];
      const times = JSON.parse(props.getProperty("QT_SENT") || "[]").filter(
        (t) => t > now - 86400,
      );
      const reserve = notice ? 0 : 5;
      if (
        used[nonce] ||
        times.length >= 100 - reserve ||
        MailApp.getRemainingDailyQuota() <= reserve
      )
        return reply(false);
      used[nonce] = timestamp + 90;
      times.push(now);
      props.setProperties({
        QT_NONCES: JSON.stringify(used),
        QT_SENT: JSON.stringify(times),
      });
      const safe = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>");
      MailApp.sendEmail({
        to,
        subject,
        body: text,
        name: "QuizTantra",
        htmlBody:
          '<div style="font:16px/1.6 Arial;color:#20211e;max-width:540px;margin:auto;padding:24px;border-top:5px solid #bafa38"><b>QuizTantra</b><h2>' +
          subject +
          '</h2><p style="overflow-wrap:anywhere">' +
          safe +
          "</p><hr><small>Keep your password and verification codes private.</small></div>",
      });
      return reply(true);
    } finally {
      lock.releaseLock();
    }
  } catch (_) {
    return reply(false);
  }
}
