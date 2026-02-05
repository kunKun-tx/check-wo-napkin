import checkSVG from "./assets/check1.svg";
import { formatUSD, numberToWords } from "./utils.js";

const CHECK_W_IN = 6.0;
const CHECK_H_IN = 2.75;
const ASPECT = CHECK_W_IN / CHECK_H_IN;

const EXPORT_DPI = 300;
const EXPORT_W_PX = Math.round(CHECK_W_IN * EXPORT_DPI);
const EXPORT_H_PX = Math.round(CHECK_H_IN * EXPORT_DPI);

const PREVIEW_DPR = 1; //todo: add a selector?

const canvas = document.getElementById("c");
if (!canvas) throw new Error("Canvas dom not found");
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("Could not get 2D context");

const els = {
	name: document.getElementById("name"),
	street: document.getElementById("street"),
	csz: document.getElementById("csz"),
	date: document.getElementById("date"),
	payee: document.getElementById("payee"),
	amountNum: document.getElementById("amountNum"),
	amountWords: document.getElementById("amountWords"),
	memo: document.getElementById("memo"),
	routing: document.getElementById("routing"),
	account: document.getElementById("account"),
	checkNo: document.getElementById("checkNo"),
	signature: document.getElementById("signature"),
};

function assertEl(id, el) {
	if (!el) throw new Error(`Missing required input dom, id="${id}"`);
	return el;
}

for (const [k, el] of Object.entries(els)) assertEl(k, el);
assertEl("btnPNG", document.getElementById("btnPNG"));

const bgImg = new Image();
bgImg.src = checkSVG;
const bgReady = new Promise((resolve, reject) => {
	bgImg.onload = () => resolve(true);
	bgImg.onerror = (e) => reject(e);
});

document.getElementById("btnPNG").addEventListener("click", () => {
	savePNG().catch(console.error);
});

if (!els.date.value) {
	els.date.value = formatDateMMDDYYYY(new Date());
}

// Keep amount words in sync
syncAmountWords();

let renderQueued = false;
for (const k of Object.keys(els)) {
	els[k].addEventListener("input", () => {
		if (k === "amountNum") syncAmountWords();
		if (k === "routing")
			els.routing.value = digitsOnly(els.routing.value).slice(0, 9);
		if (k === "account")
			els.account.value = digitsOnly(els.account.value).slice(0, 17);
		queueRender();
	});

	els[k].addEventListener("change", () => {
		if (k === "amountNum") syncAmountWords();
		if (k === "routing")
			els.routing.value = digitsOnly(els.routing.value).slice(0, 9);
		if (k === "account")
			els.account.value = digitsOnly(els.account.value).slice(0, 17);
		queueRender();
	});
}

function queueRender() {
	if (renderQueued) return;
	renderQueued = true;
	requestAnimationFrame(() => {
		renderQueued = false;
		renderPreview().catch(console.error);
	});
}

const ro = new ResizeObserver(() => queueRender());
ro.observe(canvas);

renderPreview().catch(console.error);

function digitsOnly(s) {
	return String(s || "").replace(/\D+/g, "");
}

function formatDateMMDDYYYY(d) {
	const mm = String(d.getMonth() + 1).padStart(2, "0");
	const dd = String(d.getDate()).padStart(2, "0");
	const yyyy = String(d.getFullYear());
	return `${mm}/${dd}/${yyyy}`;
}

// the imperial system is evil!!!
function parseMMDDYYYY(s) {
	const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || "").trim());
	if (!m) return null;
	const month = Number(m[1]);
	const day = Number(m[2]);
	const year = Number(m[3]);
	if (
		!Number.isFinite(month) ||
		!Number.isFinite(day) ||
		!Number.isFinite(year)
	)
		return null;
	if (month < 1 || month > 12) return null;
	if (day < 1 || day > 31) return null;

	// Light validation using Date normalization
	const dt = new Date(year, month - 1, day);
	if (
		dt.getFullYear() !== year ||
		dt.getMonth() !== month - 1 ||
		dt.getDate() !== day
	)
		return null;

	const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
	return { year, month, day, iso };
}

function computeScale(targetWpx, targetHpx) {
	return {
		sx: targetWpx / CHECK_W_IN,
		sy: targetHpx / CHECK_H_IN,
	};
}

function syncAmountWords() {
	const input = els.amountNum;
	const n = Number(input.value);

	if (!Number.isFinite(n) || n < 0) {
		els.amountWords.value = "";
		return;
	}

	const dollars = Math.floor(n);
	const cents = Math.round((n - dollars) * 100);

	const safeDollars = cents === 100 ? dollars + 1 : dollars;
	const safeCents = cents === 100 ? 0 : cents;

	const dollarWords = numberToWords(safeDollars);
	const centsText = String(safeCents).padStart(2, "0");

	const prettyDollarWords =
		dollarWords.length > 0
			? dollarWords[0].toUpperCase() + dollarWords.slice(1)
			: "";

	els.amountWords.value = `${prettyDollarWords} and ${centsText}/100`;
}

async function renderPreview() {
	await bgReady;

	const rect = canvas.getBoundingClientRect();
	const cssW = Math.max(320, Math.round(rect.width));
	const cssH = Math.round(cssW / ASPECT);

	canvas.style.height = `${cssH}px`;

	canvas.width = Math.round(cssW * PREVIEW_DPR);
	canvas.height = Math.round(cssH * PREVIEW_DPR);

	ctx.setTransform(PREVIEW_DPR, 0, 0, PREVIEW_DPR, 0, 0);
	ctx.clearRect(0, 0, cssW, cssH);

	ctx.drawImage(bgImg, 0, 0, cssW, cssH);

	const { sx, sy } = computeScale(cssW, cssH);
	ctx.save();
	ctx.setTransform(PREVIEW_DPR * sx, 0, 0, PREVIEW_DPR * sy, 0, 0);
	drawOverlayInInches(ctx);
	ctx.restore();
}

async function renderExportPNGBlob() {
	await bgReady;

	const offscreen =
		typeof OffscreenCanvas !== "undefined"
			? new OffscreenCanvas(EXPORT_W_PX, EXPORT_H_PX)
			: document.createElement("canvas");

	if (!(offscreen instanceof OffscreenCanvas)) {
		offscreen.width = EXPORT_W_PX;
		offscreen.height = EXPORT_H_PX;
	}

	const c = offscreen.getContext("2d");
	if (!c) throw new Error("Could not get export canvas context");

	c.setTransform(1, 0, 0, 1, 0, 0);
	c.clearRect(0, 0, EXPORT_W_PX, EXPORT_H_PX);

	c.drawImage(bgImg, 0, 0, EXPORT_W_PX, EXPORT_H_PX);

	const { sx, sy } = computeScale(EXPORT_W_PX, EXPORT_H_PX);
	c.save();
	c.setTransform(sx, 0, 0, sy, 0, 0);
	drawOverlayInInches(c);
	c.restore();

	if (offscreen instanceof OffscreenCanvas) {
		return await offscreen.convertToBlob({ type: "image/png" });
	}

	return await new Promise((resolve) => {
		offscreen.toBlob((blob) => resolve(blob), "image/png");
	});
}

function validateBeforeDownload() {
	// Native validation first (required/min/max/pattern/etc.)
	const requiredEls = [
		els.name,
		els.street,
		els.csz,
		els.date,
		els.checkNo,
		els.payee,
		els.amountNum,
		els.routing,
		els.account,
	];

	for (const el of requiredEls) {
		if (!el.checkValidity()) {
			el.reportValidity();
			return false;
		}
	}

	// Extra strict validations
	const dt = parseMMDDYYYY(els.date.value);
	if (!dt) {
		els.date.setCustomValidity("Use a valid date in MM/DD/YYYY format.");
		els.date.reportValidity();
		els.date.setCustomValidity("");
		return false;
	}

	const checkNo = Number(els.checkNo.value);
	if (!Number.isInteger(checkNo) || checkNo < 1001 || checkNo > 9999) {
		els.checkNo.setCustomValidity(
			"Check number must be an integer between 1001 and 9999.",
		);
		els.checkNo.reportValidity();
		els.checkNo.setCustomValidity("");
		return false;
	}

	const amt = Number(els.amountNum.value);
	if (!Number.isFinite(amt) || amt < 0) {
		els.amountNum.setCustomValidity("Amount must be a non-negative number.");
		els.amountNum.reportValidity();
		els.amountNum.setCustomValidity("");
		return false;
	}

	// Enforce max 2 decimals (type=number sometimes allows more in some browsers)
	const amtStr = String(els.amountNum.value);
	const dec = amtStr.split(".")[1] || "";
	if (dec.length > 2) {
		els.amountNum.setCustomValidity(
			"Amount can have at most 2 decimal places.",
		);
		els.amountNum.reportValidity();
		els.amountNum.setCustomValidity("");
		return false;
	}

	// Digits-only checks (we also strip while typing)
	if (!/^\d{9}$/.test(els.routing.value)) {
		els.routing.setCustomValidity("Routing number must be exactly 9 digits.");
		els.routing.reportValidity();
		els.routing.setCustomValidity("");
		return false;
	}

	if (!/^\d{4,17}$/.test(els.account.value)) {
		els.account.setCustomValidity("Account number must be 4–17 digits.");
		els.account.reportValidity();
		els.account.setCustomValidity("");
		return false;
	}

	return true;
}

async function savePNG() {
	if (!validateBeforeDownload()) return;

	const blob = await renderExportPNGBlob();
	if (!blob) throw new Error("Failed to export PNG");

	const dt = parseMMDDYYYY(els.date.value);
	const safeDate = dt ? dt.iso : "date-unknown";

	const checkNo = String(els.checkNo.value || "").trim() || "check";
	const filename = `${safeDate}-CHECK-${checkNo}.png`;

	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	URL.revokeObjectURL(url);
}

function drawOverlayInInches(c) {
	c.fillStyle = "#111";
	c.strokeStyle = "#111";
	c.lineWidth = 0.01;

	const L = 0.25;
	const B = 0.05;

	c.textBaseline = "alphabetic";

	c.textAlign = "left";
	c.font = `0.12px Arial, sans-serif`;
	c.fillText(String(els.name.value || ""), L, 0.35);
	c.fillText(String(els.street.value || ""), L, 0.35 + B * 2.6);
	c.fillText(String(els.csz.value || ""), L, 0.35 + B * 5.2);

	c.textAlign = "right";
	c.font = `0.16px Arial, sans-serif`;
	c.fillText(String(els.checkNo.value || ""), 5.75, 0.35);

	c.textAlign = "left";
	c.font = `0.14px Arial, sans-serif`;
	c.fillText(String(els.date.value || ""), 4.75, 0.6);

	c.font = `italic 0.12px Arial, sans-serif`;
	c.fillText("Pay to the order of", L, 0.9);
	c.font = `0.16px Arial, sans-serif`;
	c.fillText(String(els.payee.value || ""), L, 1.1);
	line(c, L, 1.1 + B, 4.3, 1.1 + B);

	const amtBoxX = 4.6;
	const amtBoxY = 0.85;
	const amtBoxW = 1.15;
	const amtBoxH = 0.3;

	c.save();
	c.fillStyle = "rgba(255, 255, 255, 0.5)";
	c.fillRect(amtBoxX, amtBoxY, amtBoxW, amtBoxH);
	c.restore();

	c.font = `bold 0.2px Arial, sans-serif`;
	c.fillText(`$`, amtBoxX - 0.2, amtBoxY + 0.22);

	c.strokeRect(amtBoxX, amtBoxY, amtBoxW, amtBoxH);
	c.textAlign = "left";
	c.font = `bold 0.18px Arial, sans-serif`;
	c.fillText(
		`${formatUSD(els.amountNum.value)}`,
		amtBoxX + 0.06,
		amtBoxY + 0.22,
	);

	c.textAlign = "left";
	c.font = `0.16px Arial, sans-serif`;
	c.fillText(String(els.amountWords.value || ""), L, 1.4);
	line(c, L, 1.4 + B, 5.1, 1.4 + B);
	c.font = `bold 0.12px Arial, sans-serif`;
	c.fillText("DOLLARS", 5.15, 1.45);

	c.font = `bold 0.12px Arial, sans-serif`;
	c.fillText("American First National Bank", L, 1.68);

	c.font = `italic 0.12px Arial, sans-serif`;
	c.fillText("Memo", L, 1.9);
	c.font = `0.14px Arial, sans-serif`;
	c.fillText(String(els.memo.value || ""), L, 2.1);
	line(c, L, 2.1 + B, 2.5, 2.1 + B);

	c.textAlign = "right";
	c.font = `italic 0.12px Arial, sans-serif`;
	c.fillText("Signature", 5.75, 1.9);

	const sig = String(els.signature.value || "").trim();
	if (sig) {
		c.textAlign = "left";
		c.font = `0.20px "Brush Script MT", "Segoe Script", "Comic Sans MS", cursive`;
		c.fillText(sig, 4.1, 2.1);
	}
	line(c, 3.9, 2.1 + B, 5.75, 2.1 + B);

	const micrBandH = 0.55;
	const micrBandY = CHECK_H_IN - micrBandH - 0.12;

	c.save();
	c.fillStyle = "rgba(255,255,255,0.5)";
	c.fillRect(0.15, micrBandY + 0.1, 5.7, micrBandH - 0.15);
	c.restore();

	c.fillStyle = "#111";
	c.textAlign = "left";
	c.font = '0.22px micrenc, "OCR A Std", "OCR A Extended", monospace';

	const routing = String(els.routing.value || "");
	const account = String(els.account.value || "");
	const checkNo = String(els.checkNo.value || "");
	const micr = `a${routing}a   ${account}c ${checkNo}`;
	c.fillText(micr, 0.28, micrBandY + 0.37);

	c.font = "bold 2px Arial";
	c.fillStyle = "rgba(155,255,255,0.6)";
	c.fillText("VOID", 0.6, 2);
}

function line(c, x1, y1, x2, y2) {
	c.beginPath();
	c.moveTo(x1, y1);
	c.lineTo(x2, y2);
	c.stroke();
}
