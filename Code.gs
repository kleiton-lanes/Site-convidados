const LEGACY_RESPONSE_HEADERS = [
  "Data/Hora",
  "Convidado Principal",
  "Acompanhantes",
  "Total",
];
const CONFIRMED_SHEET_NAME = "Confirmados";
const ABSENT_SHEET_NAME = "Não Comparecerão";
const CURRENT_GUEST_HEADERS = [
  "Nome Completo",
  "Data/Hora da resposta",
];
const ATTENDING_STATUS = "Comparecerá";
const ABSENT_STATUS = "Não comparecerá";

/**
 * Mantém a primeira aba para confirmados e a segunda para ausências.
 * Cole este arquivo no projeto Apps Script vinculado à planilha e publique como Web App.
 * Configure SPREADSHEET_ID em Configurações do projeto > Propriedades do script.
 * Ao atualizar o código, publique uma nova versão do Web App.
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
    const responseType =
      payload.responseType === undefined ? "present" : payload.responseType;

    if (!mainName) {
      throw new Error("O nome do convidado principal é obrigatório.");
    }
    if (responseType !== "present" && responseType !== "absent") {
      throw new Error("O tipo de resposta informado é inválido.");
    }

    const companions = Array.isArray(payload.acompanhantes)
      ? payload.acompanhantes.map((name) => String(name).trim()).filter(Boolean)
      : [];
    const names = [mainName, ...companions];
    const duplicateNames = findDuplicateNames(names);
    if (duplicateNames.length > 0) {
      return createResponsePage(
        { status: "duplicate", duplicates: duplicateNames },
        requestId,
      );
    }

    const spreadsheetId = PropertiesService.getScriptProperties().getProperty(
      "SPREADSHEET_ID",
    );
    if (!spreadsheetId) {
      throw new Error(
        "Configure a propriedade de script SPREADSHEET_ID nas configurações do projeto.",
      );
    }

    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {
      const statusSheets = getStatusSheets(spreadsheet);
      const currentResponses = readCurrentResponses(
        statusSheets.confirmed,
        statusSheets.absent,
      );
      const submittedAt = new Date();
      const status =
        responseType === "present" ? ATTENDING_STATUS : ABSENT_STATUS;
      names.forEach((name) => {
        setCurrentResponse(
          currentResponses,
          name,
          status,
          submittedAt,
        );
      });
      writeStatusSheets(statusSheets, currentResponses);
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

function findDuplicateNames(candidateNames) {
  const seenNames = new Set();
  const duplicateNames = [];
  candidateNames.forEach((name) => {
    const normalizedName = normalizeGuestName(name);
    if (seenNames.has(normalizedName)) {
      duplicateNames.push(name);
    } else {
      seenNames.add(normalizedName);
    }
  });

  return [...new Set(duplicateNames)];
}

function getStatusSheets(spreadsheet) {
  const sheets = spreadsheet.getSheets();
  const confirmedSheet = sheets[0];
  if (!confirmedSheet) {
    throw new Error("A planilha não possui uma primeira aba.");
  }

  const absentSheet = sheets[1] || spreadsheet.insertSheet(ABSENT_SHEET_NAME);
  renameStatusSheet(spreadsheet, confirmedSheet, CONFIRMED_SHEET_NAME);
  renameStatusSheet(spreadsheet, absentSheet, ABSENT_SHEET_NAME);

  return { confirmed: confirmedSheet, absent: absentSheet };
}

function renameStatusSheet(spreadsheet, sheet, name) {
  const existingSheet = spreadsheet.getSheetByName(name);
  if (existingSheet && existingSheet.getSheetId() !== sheet.getSheetId()) {
    throw new Error(
      `Já existe outra aba chamada "${name}". Renomeie-a antes de atualizar a lista.`,
    );
  }
  if (sheet.getName() !== name) {
    sheet.setName(name);
  }
}

function readCurrentResponses(confirmedSheet, absentSheet) {
  const currentResponses = new Map();
  const firstLastRow = confirmedSheet.getLastRow();

  if (firstLastRow === 0) {
    readRosterSheet(absentSheet, ABSENT_STATUS, currentResponses);
    return currentResponses;
  }

  const firstHeaders = confirmedSheet
    .getRange(1, 1, 1, LEGACY_RESPONSE_HEADERS.length + 1)
    .getDisplayValues()[0];
  if (
    LEGACY_RESPONSE_HEADERS.every(
      (header, index) => firstHeaders[index] === header,
    )
  ) {
    readLegacyResponses(confirmedSheet, firstHeaders, currentResponses);
    return currentResponses;
  }

  if (!readRosterSheet(confirmedSheet, ATTENDING_STATUS, currentResponses)) {
    throw new Error(
      "A primeira aba não corresponde ao histórico ou à lista atual de convidados.",
    );
  }
  if (absentSheet.getLastRow() > 0) {
    if (!readRosterSheet(absentSheet, ABSENT_STATUS, currentResponses)) {
      throw new Error(
        "A segunda aba não corresponde à lista atual de ausências.",
      );
    }
  }

  return currentResponses;
}

function readLegacyResponses(sheet, headers, currentResponses) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return;
  }

  const rows = sheet
    .getRange(2, 1, lastRow - 1, LEGACY_RESPONSE_HEADERS.length + 1)
    .getValues();
  rows.forEach(([date, mainName, companionList, , responseStatus], index) => {
    const status =
      headers[LEGACY_RESPONSE_HEADERS.length] === "Resposta"
        ? String(responseStatus || ATTENDING_STATUS).trim()
        : ATTENDING_STATUS;
    if (status !== ATTENDING_STATUS && status !== ABSENT_STATUS) {
      throw new Error(
        `A resposta na linha ${index + 2} do histórico não é válida.`,
      );
    }

    const names = [
      getPlainGuestName(mainName),
      ...String(companionList || "")
        .split(",")
        .map(getPlainGuestName),
    ];
    names.forEach((name) =>
      setCurrentResponse(currentResponses, name, status, date),
    );
  });
}

function readRosterSheet(sheet, defaultStatus, currentResponses) {
  const lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    return true;
  }

  const headers = sheet.getRange(1, 1, 1, 3).getDisplayValues()[0];
  const hasStatusColumn =
    headers[0] === "Nome Completo" &&
    headers[1] === "Situação" &&
    headers[2] === "Última Resposta";
  const hasDateOnlyColumn =
    headers[0] === CURRENT_GUEST_HEADERS[0] &&
    headers[1] === CURRENT_GUEST_HEADERS[1];
  if (!hasStatusColumn && !hasDateOnlyColumn) {
    return false;
  }

  if (lastRow === 1) {
    return true;
  }

  const columnCount = hasStatusColumn ? 3 : 2;
  const rows = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
  rows.forEach((row, index) => {
    const name = getPlainGuestName(row[0]);
    const status = hasStatusColumn
      ? String(row[1] || defaultStatus).trim()
      : defaultStatus;
    if (status !== ATTENDING_STATUS && status !== ABSENT_STATUS) {
      throw new Error(
        `A situação na linha ${index + 2} da aba "${sheet.getName()}" não é válida.`,
      );
    }

    setCurrentResponse(
      currentResponses,
      name,
      status,
      row[hasStatusColumn ? 2 : 1],
    );
  });
  return true;
}

function setCurrentResponse(currentResponses, name, status, date) {
  const plainName = getPlainGuestName(name);
  const normalizedName = normalizeGuestName(plainName);
  if (!normalizedName) {
    return;
  }

  const existing = currentResponses.get(normalizedName);
  if (!existing || isAtLeastAsRecent(date, existing[2])) {
    currentResponses.set(normalizedName, [plainName, status, date]);
  }
}

function isAtLeastAsRecent(date, existingDate) {
  const newTimestamp = new Date(date).getTime();
  const existingTimestamp = new Date(existingDate).getTime();
  if (!Number.isFinite(newTimestamp) || !Number.isFinite(existingTimestamp)) {
    return true;
  }
  return newTimestamp >= existingTimestamp;
}

function writeStatusSheets(statusSheets, currentResponses) {
  const confirmedRows = [];
  const absentRows = [];
  currentResponses.forEach(([name, status, date]) => {
    const row = [escapeSpreadsheetText(name), date];
    if (status === ATTENDING_STATUS) {
      confirmedRows.push(row);
    } else if (status === ABSENT_STATUS) {
      absentRows.push(row);
    } else {
      throw new Error("Foi encontrada uma situação de convidado inválida.");
    }
  });

  rewriteStatusSheet(statusSheets.confirmed, confirmedRows);
  rewriteStatusSheet(statusSheets.absent, absentRows);
}

function rewriteStatusSheet(sheet, rows) {
  sheet.clearContents();
  sheet
    .getRange(1, 1, 1, CURRENT_GUEST_HEADERS.length)
    .setValues([CURRENT_GUEST_HEADERS]);
  if (rows.length > 0) {
    sheet
      .getRange(2, 1, rows.length, CURRENT_GUEST_HEADERS.length)
      .setValues(rows);
  }
}

function getPlainGuestName(value) {
  return String(value || "")
    .replace(/^'(?=[=+\-@])/, "")
    .trim();
}

function normalizeGuestName(name) {
  return getPlainGuestName(name)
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
