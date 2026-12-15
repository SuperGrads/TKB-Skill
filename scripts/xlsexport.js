// Xuat workbook Excel (dinh dang SpreadsheetML / Excel XML 2003) - khong can thu vien ngoai,
// Excel mo truc tiep duoc. Tra ve chuoi XML; goi noi dinh dang bang Blob + <a download>.
(function (global) {
  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function sheetXml(name, rows, colWidths) {
    const safeName = String(name).slice(0, 31).replace(/[\[\]\*\/\\\?:]/g, " ");
    let cols = "";
    (colWidths || []).forEach((w) => {
      cols += `<Column ss:Width="${w}"/>`;
    });
    let rowsXml = "";
    for (const row of rows) {
      rowsXml += "<Row>";
      for (const cell of row) {
        let styleAttr = "";
        let text = cell;
        let bold = false;
        let wrap = false;
        if (cell && typeof cell === "object") {
          text = cell.v;
          bold = !!cell.bold;
          wrap = !!cell.wrap;
        }
        const styleId = bold ? (wrap ? "sBoldWrap" : "sBold") : wrap ? "sWrap" : "sDefault";
        rowsXml += `<Cell ss:StyleID="${styleId}"><Data ss:Type="String">${esc(text)}</Data></Cell>`;
      }
      rowsXml += "</Row>";
    }
    return `<Worksheet ss:Name="${esc(safeName)}"><Table>${cols}${rowsXml}</Table></Worksheet>`;
  }

  function buildWorkbookXml(sheets) {
    let sheetsXml = "";
    for (const s of sheets) sheetsXml += sheetXml(s.name, s.rows, s.colWidths);
    return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
 <Style ss:ID="sDefault"><Alignment ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/></Borders></Style>
 <Style ss:ID="sWrap"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/></Borders></Style>
 <Style ss:ID="sBold"><Font ss:Bold="1"/><Alignment ss:Vertical="Center"/><Interior ss:Color="#1F4E78" ss:Pattern="Solid"/><Font ss:Color="#FFFFFF" ss:Bold="1"/></Style>
 <Style ss:ID="sBoldWrap"><Font ss:Bold="1"/><Alignment ss:Vertical="Center" ss:WrapText="1"/></Style>
</Styles>
${sheetsXml}
</Workbook>`;
  }

  function downloadWorkbook(sheets, filename) {
    const xml = buildWorkbookXml(sheets);
    const blob = new Blob([xml], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  global.XlsExport = { downloadWorkbook };
})(typeof window !== "undefined" ? window : globalThis);
