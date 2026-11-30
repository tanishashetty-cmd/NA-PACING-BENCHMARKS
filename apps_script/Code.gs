var SPREADSHEET_ID = "1rkxWUoKtRaIxT-RdkPr6c5E4De83AchK8_psiiaM54Q";
var TAB_ID = 458358654;

function syncNaPacingCheckpoints() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty("GIST_TOKEN");
  var gistId = props.getProperty("GIST_ID");
  if (!token || !gistId) {
    throw new Error("Add script properties GIST_TOKEN and GIST_ID.");
  }
  var gistResponse = UrlFetchApp.fetch("https://api.github.com/gists/" + gistId, {
    headers: { Authorization: "token " + token, "User-Agent": "na-pacing-sync" },
    muteHttpExceptions: true,
  });
  if (gistResponse.getResponseCode() !== 200) {
    throw new Error("Gist read failed: " + gistResponse.getResponseCode());
  }
  var file = JSON.parse(gistResponse.getContentText()).files["na_pacing_checkpoints.csv"];
  if (!file) {
    throw new Error("na_pacing_checkpoints.csv is not on the gist yet. Run the GitHub workflow once.");
  }
  var csv = file.content;
  if (file.truncated) {
    var rawResponse = UrlFetchApp.fetch(file.raw_url, {
      headers: { Authorization: "token " + token, "User-Agent": "na-pacing-sync" },
      muteHttpExceptions: true,
    });
    if (rawResponse.getResponseCode() !== 200) {
      throw new Error("Gist file read failed: " + rawResponse.getResponseCode());
    }
    csv = rawResponse.getContentText();
  }
  var rows = Utilities.parseCsv(csv);
  var sheet = findTab();
  sheet.clearContents();
  if (!rows.length) {
    return;
  }
  sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
}

function findTab() {
  var spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  var tabs = spreadsheet.getSheets();
  for (var i = 0; i < tabs.length; i++) {
    if (tabs[i].getSheetId() === TAB_ID) {
      return tabs[i];
    }
  }
  throw new Error("The tab from the pacing workbook link was not found.");
}
