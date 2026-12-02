"""Renders the extraction set to PDFs with controlled quality degradation. Needs Pillow and numpy."""
import io, json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.join(os.path.dirname(__file__), "extraction-set")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"; BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
W, H = 1240, 1754
LABELS = {
 "A": ["Loan proposal / account no.", "Sanctioned loan amount", "Loan term (months)", "Type of instalments", "EPI", "Interest rate (% p.a.), fixed", "Processing fee", "GST on fees", "Insurance charges, payable to third party", "Amount disbursed to borrower", "Total interest charge", "Annual Percentage Rate (APR)", "Penal charges", "Foreclosure charges", "KFS validity (working days)", "Cooling-off / look-up period (days)", "Type of loan"],
 "B": ["Reference number", "Principal amount", "Tenure", "Repayment type", "Monthly instalment", "Rate of interest per annum", "Fee for processing", "Goods and services tax on fee", "Insurance premium (third party)", "Net amount credited to you", "Interest payable over loan life", "Effective annualised cost (APR)", "Charges on late payment", "Charges on prepayment / foreclosure", "Offer valid for (working days)", "Cooling-off period (days)", "Loan category"]}
def inr(x, sym):
    s = f"{abs(x):.2f}"; i, d = s.split("."); r = i[-3:]; i = i[:-3]
    while i: r = i[-2:] + "," + r; i = i[:-2]
    return f"{sym}{r}.{d}"
def values(L, sym):
    m = lambda k: "-" if L.get(k) in (None, "") else inr(L[k], sym)
    return [L.get("proposalNo") or "-", m("amount"), str(L["tenureMonths"]), "Equal monthly instalments", m("emi"), f"{L['interestRate']:.2f}%", m("processingFee"), m("gst"), m("insurance") if L.get("insurance") else "Nil", m("netDisbursed"), m("totalInterest"),
            "-" if L.get("statedApr") is None else f"{L['statedApr']:.2f}%", L.get("penal") or "-", L.get("foreclosure") or "-", str(L.get("validityWorkingDays") or "-"), str(L.get("coolingOffDays") if L.get("coolingOffDays") is not None else "Not applicable"), "Digital loan" if L.get("isDigital") else "Non-digital loan"]
def page_facts(d):
    L, st = d["loan"], d["style"]; im = Image.new("RGB", (W, H), "white"); g = ImageDraw.Draw(im); f = lambda s, b=False: ImageFont.truetype(BOLD if b else FONT, s)
    g.text((60, 50), "KEY FACTS STATEMENT" if st == "A" else "LOAN SUMMARY SHEET", font=f(40, True), fill="black")
    g.text((60, 105), "Part 1: Interest rate and fees/charges" if st == "A" else "Key terms of your loan offer", font=f(24), fill=(60, 60, 60))
    sym = "₹" if d["id"].__hash__() % 2 == 0 or True else "Rs."; sym = "₹" if len(d["id"]) % 2 else "Rs. "
    y = 180
    for lab, val in zip(LABELS[st], values(L, sym)):
        g.rectangle([60, y, W - 60, y + 74], outline=(120, 120, 120), width=2); g.line([620, y, 620, y + 74], fill=(120, 120, 120), width=2)
        g.text((78, y + 20), lab, font=f(24), fill="black"); g.text((640, y + 20), val, font=f(26, True), fill="black"); y += 74
    return im
def pages_schedule(d):
    rows = d["loan"].get("schedule") or []; out = []
    for i in range(0, len(rows), 30):
        im = Image.new("RGB", (W, H), "white"); g = ImageDraw.Draw(im); f = lambda s, b=False: ImageFont.truetype(BOLD if b else FONT, s)
        g.text((60, 50), "Repayment schedule" if d["style"] == "A" else "Instalment table", font=f(34, True), fill="black"); y = 130
        for j, h in enumerate(["No.", "Principal", "Interest", "Balance"]): g.text((80 + j * 280, y), h, font=f(24, True), fill="black")
        y += 50
        for r in rows[i:i + 30]:
            g.line([60, y - 6, W - 60, y - 6], fill=(190, 190, 190), width=1)
            for j, v in enumerate([str(r["n"]), inr(r["principal"], ""), inr(r["interest"], ""), inr(r["closing"], "")]): g.text((80 + j * 280, y), v, font=f(24), fill="black")
            y += 52
        out.append(im)
    return out
def degrade(im, level, rnd):
    if level == "clean": return im
    p = {"medium": (1.2, 0.8, 6, 60, 0.8), "rough": (2.6, 1.6, 14, 35, 0.55)}[level]
    im = im.rotate(rnd.uniform(-p[0], p[0]), expand=False, fillcolor="white", resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(p[1]))
    a = np.asarray(im).astype("float32"); a += np.random.default_rng(rnd.randint(0, 9999)).normal(0, p[2], a.shape)
    if level == "rough": a *= np.linspace(0.78, 1.0, a.shape[1])[None, :, None]
    im = Image.fromarray(np.clip(a, 0, 255).astype("uint8")); im = im.resize((int(W * p[4]), int(H * p[4])), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=p[3]); return Image.open(b).convert("RGB")
if __name__ == "__main__":
    docs = json.load(open(os.path.join(HERE, "docs.json"))); rnd = random.Random(2026)
    for d in docs:
        ims = [degrade(i, d["level"], rnd) for i in [page_facts(d)] + pages_schedule(d)]
        ims[0].save(os.path.join(HERE, d["file"]), "PDF", save_all=True, append_images=ims[1:], resolution=150)
    print(len(docs), "PDFs written")
