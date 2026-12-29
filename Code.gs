const RESPONSE_HEADERS = [
  "Data/Hora",
  "Convidado Principal",
  "Acompanhantes",
  "Total",
];

/**
 * Recebe o RSVP enviado pelo site e acrescenta os dados à primeira aba da planilha.
 * Para usar: cole este arquivo no projeto Apps Script vinculado à planilha e publique
 * o projeto como um Web App. Antes, configure a propriedade de script SPREADSHEET_ID
 * em Configurações do projeto > Propriedades do script. Ao atualizar o código,
 * publique uma nova versão do Web App.
 */
function doPost(e) {
  let requestId = "";

  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("A requisição não contém dados.");
    }

    const requestBody =
      e.parameter && e.parameter.payload
        ? e.parameter.payload
        : e.postData.contents;
    const payload = JSON.parse(requestBody);
    requestId = String(payload.requestId || "");
    const mainName = String(payload.nomePrincipal || "").trim();

    if (!mainName) {
      throw new Error("O nome do convidado principal é obrigatório.");
    }

    const companions = Array.isArray(payload.acompanhantes)
      ? payload.acompanhantes.map((name) => String(name).trim()).filter(Boolean)
      : [];
    const safeMainName = escapeSpreadsheetText(mainName);
    const safeCompanions = companions.map(escapeSpreadsheetText);
    const spreadsheetId = PropertiesService.getScriptProperties().getProperty(
      "SPREADSHEET_ID",
    );
    if (!spreadsheetId) {
      throw new Error(
        "Configure a propriedade de script SPREADSHEET_ID nas configurações do projeto.",
      );
    }

    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(RESPONSE_HEADERS);
      }

      const duplicateNames = findDuplicateNames(sheet, [
        mainName,
        ...companions,
      ]);
      if (duplicateNames.length > 0) {
        return createResponsePage({
          status: "duplicate",
          duplicates: duplicateNames,
        }, requestId);
      }

      sheet.appendRow([
        new Date(),
        safeMainName,
        safeCompanions.join(", "),
        companions.length + 1,
      ]);

      return createResponsePage({ status: "ok" }, requestId);
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error(error);
    return createResponsePage(
      { status: "error", message: error.message },
      requestId,
    );
  }
}

function findDuplicateNames(sheet, candidateNames) {
  const lastRow = sheet.getLastRow();
  const registeredNames = new Set();

  if (lastRow > 1) {
    const rows = sheet.getRange(2, 2, lastRow - 1, 2).getDisplayValues();
    rows.forEach(([mainName, companionList]) => {
      [mainName, ...companionList.split(",")].forEach((name) => {
        const normalizedName = normalizeGuestName(name);
        if (normalizedName) {
          registeredNames.add(normalizedName);
        }
      });
    });
  }

  const seenNames = new Set();
  const duplicateNames = [];
  candidateNames.forEach((name) => {
    const normalizedName = normalizeGuestName(name);
    if (registeredNames.has(normalizedName) || seenNames.has(normalizedName)) {
      duplicateNames.push(name);
    } else {
      seenNames.add(normalizedName);
    }
  });

  return [...new Set(duplicateNames)];
}

function normalizeGuestName(name) {
  return String(name)
    .replace(/^'(?=[=+\-@])/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function escapeSpreadsheetText(value) {
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function createResponsePage(data, requestId) {
  const response = JSON.stringify({ ...data, requestId }).replace(
    /</g,
    "\\u003c",
  );
  return HtmlService.createHtmlOutput(
    `<script>window.top.postMessage(${response}, "*");</script>`,
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
