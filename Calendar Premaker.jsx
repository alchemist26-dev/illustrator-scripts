// Calendar Premaker
// Horizontal orientation, any week start, custom weekly holidays and colors
// For Adobe Illustrator

// version 0.4.0
// based on 0.3.2 (c) vd, ai-js@mail.ru

(function () {

var AppCap = "Calendar Premaker";

// Index 0 = Sunday, the same as JavaScript Date.getDay()
var DAY_FULL  = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
var DAY_SHORT = ["sun","mon","tue","wed","thu","fri","sat"];
var INPUT_ORDER = [6,0,1,2,3,4,5]; // order of fields in the dialog: Sat..Fri

// ---------- Defaults (change these if you like) ----------
var DEF_MONTHS   = "January,February,March,April,May,June,July,August,September,October,November,December";
var DEF_HOLIDAYS = "21/2,26/3,14/4,1/5,16/12";
var DEF_START    = 6;              // Saturday
var DEF_WEEKEND  = [5];            // Friday
var DEF_HOLCOLOR = "0,90,60,0";    // C,M,Y,K or #RRGGBB
var DEF_DAYCOLOR = "90,60,0,0";

var CellHeight = 20;
var CellWidth  = 30;

var cfg = showDialog();
if (cfg) makeCalendar(cfg);

// ---------- Helpers ----------
function trim(s) { return String(s).replace(/^\s+|\s+$/g, ""); }

function contains(arr, v) {
	for (var i = 0; i < arr.length; i++) if (arr[i] == v) return true;
	return false;
}

function daysInMonth(year, month) { // month: 0..11
	return new Date(year, month + 1, 0).getDate();
}

// Accepts "#RRGGBB" or "C,M,Y,K". Returns null if invalid.
function parseColor(text) {
	var s = trim(text);
	var hex = s.match(/^#?([0-9a-fA-F]{6})$/);
	if (hex) {
		var n = parseInt(hex[1], 16);
		return { type: "rgb", v: [(n >> 16) & 255, (n >> 8) & 255, n & 255] };
	}
	var p = s.split(",");
	if (p.length != 4) return null;
	var v = [];
	for (var i = 0; i < 4; i++) {
		var t = trim(p[i]);
		var num = Number(t);
		if (t === "" || isNaN(num) || num < 0 || num > 100) return null;
		v.push(num);
	}
	return { type: "cmyk", v: v };
}

function rgbToCmyk(rgb) {
	try { // uses Illustrator's color management when available
		return app.convertSampleColor(ImageColorSpace.RGB, rgb,
			ImageColorSpace.CMYK, ColorConvertPurpose.defaultpurpose);
	} catch (e) {
		var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
		var k = 1 - Math.max(r, g, b);
		if (k == 1) return [0, 0, 0, 100];
		return [(1 - r - k) / (1 - k) * 100, (1 - g - k) / (1 - k) * 100,
			(1 - b - k) / (1 - k) * 100, k * 100];
	}
}

function makeColor(parsed) {
	var v = (parsed.type == "rgb") ? rgbToCmyk(parsed.v) : parsed.v;
	var c = new CMYKColor();
	c.cyan = v[0]; c.magenta = v[1]; c.yellow = v[2]; c.black = v[3];
	return c;
}

// "1/5, 16/12" -> { "1/5": true, "16/12": true }. Throws on a bad entry.
function parseHolidays(text, year) {
	var result = {};
	var list = text.split(",");
	for (var i = 0; i < list.length; i++) {
		var item = trim(list[i]);
		if (item === "") continue;
		var m = item.match(/^(\d{1,2})\s*\/\s*(\d{1,2})$/);
		var day = m ? Number(m[1]) : 0;
		var month = m ? Number(m[2]) : 0;
		if (!m || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month - 1)) {
			throw new Error("Wrong holiday date for " + year + ": " + item + "\nUse day/month, e.g. 26/3");
		}
		result[day + "/" + month] = true;
	}
	return result;
}

// ---------- Dialog ----------
function showDialog() {
	var w = new Window("dialog", AppCap);
	w.alignChildren = "fill";

	function addRow(parent, label, value, chars) {
		var g = parent.add("group");
		var st = g.add("statictext", undefined, label);
		st.preferredSize.width = 110;
		var et = g.add("edittext", undefined, value);
		et.characters = chars;
		return et;
	}

	var yearBox = addRow(w, "Year", String(new Date().getFullYear() + 1), 8);

	var sg = w.add("group");
	var sl = sg.add("statictext", undefined, "Week starts on");
	sl.preferredSize.width = 110;
	var startList = sg.add("dropdownlist", undefined, DAY_FULL);
	startList.selection = DEF_START;

	var dp = w.add("panel", undefined, "Day names (tick = weekly holiday)");
	dp.margins = 15;
	var nameBoxes = [], offBoxes = [];
	for (var i = 0; i < 7; i++) {
		var d = INPUT_ORDER[i];
		nameBoxes[d] = addRow(dp, DAY_FULL[d], DAY_SHORT[d], 10);
		offBoxes[d] = nameBoxes[d].parent.add("checkbox", undefined, "Holiday");
		offBoxes[d].value = contains(DEF_WEEKEND, d);
	}

	var monthBox = addRow(w, "Month names", DEF_MONTHS, 55);
	var holBox   = addRow(w, "Holidays (D/M)", DEF_HOLIDAYS, 55);
	var holColor = addRow(w, "Holiday color", DEF_HOLCOLOR, 16);
	var dayColor = addRow(w, "Normal day color", DEF_DAYCOLOR, 16);
	w.add("statictext", undefined, "Color: #RRGGBB  or  C,M,Y,K (0-100)");

	var bg = w.add("group");
	bg.alignment = "right";
	bg.add("button", undefined, "Cancel", { name: "cancel" });
	var ok = bg.add("button", undefined, "Create", { name: "ok" });

	var result = null;
	ok.onClick = function () {
		var year = Number(trim(yearBox.text));
		if (!(year >= 1900 && year <= 2999 && year == Math.floor(year))) {
			alert("Enter a year between 1900 and 2999.");
			return;
		}
		var months = monthBox.text.split(",");
		if (months.length != 12) {
			alert("Enter exactly 12 month names, separated by commas. Found: " + months.length);
			return;
		}
		var i;
		for (i = 0; i < 12; i++) months[i] = trim(months[i]) || " ";

		var names = [], weekend = [];
		for (i = 0; i < 7; i++) {
			names[i] = trim(nameBoxes[i].text) || " ";
			if (offBoxes[i].value) weekend.push(i);
		}

		var hc = parseColor(holColor.text), dc = parseColor(dayColor.text);
		if (!hc || !dc) {
			alert("Wrong color. Examples: #E6192E  or  0,90,60,0");
			return;
		}

		var holidays;
		try { holidays = parseHolidays(holBox.text, year); }
		catch (e) { alert(e.message); return; }

		result = {
			year: year, start: startList.selection.index, names: names,
			weekend: weekend, months: months, holidays: holidays,
			holColor: hc, dayColor: dc
		};
		w.close(1);
	};

	w.show();
	return result;
}

// ---------- Drawing ----------
function makeCalendar(cfg) {
	var DocTop = CellHeight * 52;
	var docRef = app.documents.add(DocumentColorSpace.CMYK, CellWidth * 18, DocTop + CellHeight * 3);

	try { docRef.swatches.removeAll(); } catch (e) {}
	try { docRef.characterStyles.removeAll(); } catch (e) {}

	function charStyle(name, spotName, color) {
		var spot = docRef.spots.add();
		spot.name = spotName;
		spot.colorType = ColorModel.PROCESS;
		spot.color = color;
		var sc = new SpotColor();
		sc.spot = spot;
		var style = docRef.characterStyles.add(name);
		style.characterAttributes.fillColor = sc;
		return style;
	}

	function paraStyle(name, justification) {
		var style = docRef.paragraphStyles.add(name);
		style.paragraphAttributes.justification = justification;
		return style;
	}

	var holColor = makeColor(cfg.holColor);
	var styles = {
		day:     charStyle("Week day", "Week day color", makeColor(cfg.dayColor)),
		holiday: charStyle("Holiday", "Holiday color", holColor),
		dayCap:  charStyle("Caption of week day", "Week day caption color",
				makeColor({ type: "cmyk", v: [0, 0, 0, 70] })),
		holCap:  charStyle("Caption of weekend", "Weekend caption color", holColor),
		month:   charStyle("Caption of month", "Month caption color",
				makeColor({ type: "cmyk", v: [0, 0, 0, 100] })),
		pDate:   paraStyle("Dates", Justification.RIGHT),
		pWeek:   paraStyle("Days of week", Justification.RIGHT),
		pMonth:  paraStyle("Months", Justification.LEFT)
	};

	function addText(contents, left, top, pStyle, cStyle) {
		var t = docRef.textFrames.add();
		t.contents = contents;
		t.left = left;
		t.top = top;
		pStyle.applyTo(t.paragraphs[0], true);
		cStyle.applyTo(t.textRange);
	}

	for (var m = 0; m < 12; m++) {
		var leftMargin = CellWidth * (m < 6 ? 1 : 9);
		var blockTop = DocTop - (m % 6) * 9 * CellHeight;

		addText(cfg.months[m], leftMargin + CellWidth, blockTop + CellHeight * 2,
			styles.pMonth, styles.month);

		for (var col = 0; col < 7; col++) {
			var dow = (cfg.start + col) % 7; // real weekday shown in this column
			addText(cfg.names[dow], leftMargin + col * CellWidth, blockTop + CellHeight,
				styles.pWeek, contains(cfg.weekend, dow) ? styles.holCap : styles.dayCap);
		}

		// column of the 1st day of this month
		var offset = (new Date(cfg.year, m, 1).getDay() - cfg.start + 7) % 7;
		var total = daysInMonth(cfg.year, m);

		for (var d = 1; d <= total; d++) {
			var pos = offset + d - 1;
			var weekDay = (cfg.start + pos) % 7;
			var isOff = contains(cfg.weekend, weekDay) || cfg.holidays[d + "/" + (m + 1)] === true;
			addText(String(d),
				leftMargin + (pos % 7) * CellWidth,
				blockTop - Math.floor(pos / 7) * CellHeight,
				styles.pDate, isOff ? styles.holiday : styles.day);
		}
	}

	app.redraw();
	alert("Done!\n\nTo adjust the appearance use:\n" +
		"Window -> Type -> Paragraph Styles\n" +
		"Window -> Type -> Character Styles\n" +
		"Window -> Swatches");
}

})();
