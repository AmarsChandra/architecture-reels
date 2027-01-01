"""2D layer: UI cards (posters / phone screens), captions, camera motion, frame output."""
import math, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "assets", "fonts", "InterDisplay-ExtraBold.otf")
W, H = 1080, 1920
FPS = 30
YELLOW = (255, 222, 61)
WHITE = (255, 255, 255)
PINK = (226, 61, 120)
TEAL = (95, 214, 200)
NAVY = (36, 44, 92)


def font(size):
    return ImageFont.truetype(FONT, size)


def rrect(d, box, r, fill, outline=None, width=0):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def centered(d, cx, y, text, f, fill, stroke=0, stroke_fill=(0, 0, 0)):
    w = d.textlength(text, font=f)
    d.text((cx - w / 2, y), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)


# ------------------------------------------------------------------ cards
def card_image(card, assets):
    """Returns an RGBA image of the card (phone screen, poster, boarding pass...)."""
    t = card["type"]
    if t == "missing_poster":
        im = Image.new("RGBA", (720, 940), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        rrect(d, (0, 0, 719, 939), 18, (246, 243, 236))
        centered(d, 360, 40, card.get("title", "MISSING"), font(118), PINK)
        photo = assets.get("photo")
        if photo is not None:
            ph = photo.copy()
            pw, phh = ph.size
            # square-ish crop around the upper middle (face)
            side = int(pw * 0.92)
            top = int(phh * 0.08)
            ph = ph.crop(((pw - side) // 2, top, (pw + side) // 2, top + int(side * 1.1)))
            ph = ph.resize((560, 616))
            im.paste(ph, (80, 190))
            d.rectangle((80, 190, 640, 806), outline=NAVY, width=8)
        centered(d, 360, 830, card.get("footer", "CALL 911"), font(64), (30, 30, 30))
        return im
    if t in ("phone_missed", "phone_map", "phone_text", "phone_call"):
        im = Image.new("RGBA", (640, 1200), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        rrect(d, (0, 0, 639, 1199), 70, (18, 18, 24))
        scr = (22, 22, 617, 1177)
        if t == "phone_missed":
            rrect(d, scr, 52, NAVY)
            centered(d, 320, 170, card.get("who", "MOM"), font(84), (225, 228, 240))
            centered(d, 320, 330, str(card.get("count", 47)), font(260), PINK)
            centered(d, 320, 640, "Missed calls", font(64), (225, 228, 240))
            centered(d, 320, 760, "CALL BACK", font(52), TEAL)
        elif t == "phone_map":
            rrect(d, scr, 52, TEAL)
            for x in (150, 330, 500):
                d.rectangle((x - 22, 22, x + 22, 1177), fill=(240, 244, 244))
            for y in (260, 560, 860):
                d.rectangle((22, y - 22, 617, y + 22), fill=(240, 244, 244))
            cx, cy = card.get("dot", (330, 560))
            d.ellipse((cx - 62, cy - 62, cx + 62, cy + 62), fill=(255, 255, 255))
            d.ellipse((cx - 48, cy - 48, cx + 48, cy + 48), fill=PINK)
            centered(d, cx, cy - 150, card.get("label", "KAI"), font(70), (30, 40, 60))
        elif t == "phone_call":
            rrect(d, scr, 52, (24, 26, 40))
            centered(d, 320, 150, card.get("status", "calling..."), font(50), (170, 176, 200))
            centered(d, 320, 250, card.get("number", "911"), font(210), WHITE)
            centered(d, 320, 520, card.get("label", "Emergency"), font(58), (225, 228, 240))
            if card.get("timer"):
                centered(d, 320, 610, card["timer"], font(58), TEAL)
            for i, x in enumerate((170, 320, 470)):
                d.ellipse((x - 62, 760 - 62, x + 62, 760 + 62), fill=(58, 62, 86))
            d.ellipse((320 - 78, 1010 - 78, 320 + 78, 1010 + 78), fill=(232, 64, 76))
            d.rounded_rectangle((320 - 48, 1000, 320 + 48, 1022), 10, fill=WHITE)
        else:  # phone_text: simple message bubble screen
            rrect(d, scr, 52, (245, 245, 250))
            centered(d, 320, 90, card.get("who", "MOM"), font(56), (30, 30, 40))
            y = 220
            for msg in card.get("messages", []):
                f = font(46)
                rrect(d, (60, y, 580, y + 110), 40, (60, 132, 246))
                d.text((95, y + 28), msg, font=f, fill=WHITE)
                y += 150
        return im
    raise ValueError("unknown card type " + t)


def ease_out(x):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


def place_card(frame, card_im, t_in, card):
    """Card slides up from the bottom with a slight tilt, settles centered."""
    k = ease_out(t_in / 0.28)
    scale = card.get("scale", 1.0) * (0.92 + 0.08 * k)
    rot = card.get("tilt", -4) * (1 - k) + card.get("tilt_end", -2)
    im = card_im.resize((int(card_im.width * scale), int(card_im.height * scale)), Image.LANCZOS)
    im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sh.putalpha(im.getchannel("A").point(lambda v: int(v * 0.45)))
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    cx = W // 2 - im.width // 2
    cy = int(H * 0.40 - im.height / 2 + (1 - k) * 900)
    frame.alpha_composite(sh, (cx + 16, cy + 26))
    frame.alpha_composite(im, (cx, cy))


# ------------------------------------------------------------------ captions
def chunk_line(text, max_words=3, max_chars=16):
    """Split a line into on-screen caption chunks; returns list of list-of-words."""
    # mark every word inside a *multi word highlight* individually so chunks never split a marker
    text = re.sub(r"\*([^*]+)\*", lambda m: " ".join("*" + w + "*" for w in m.group(1).split()), text)
    words = text.split()
    chunks, cur = [], []
    for w in words:
        trial = " ".join(cur + [w]).replace("*", "")
        if cur and (len(cur) >= max_words or len(trial) > max_chars):
            chunks.append(cur)
            cur = []
        cur.append(w)
        if re.search(r"[.,!?…:;]$", w.replace("*", "")) and len(" ".join(cur)) > 6:
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    return chunks


def word_weights(words):
    ws = []
    for w in words:
        c = len(re.sub(r"[^A-Za-z0-9']", "", w)) + 2
        if re.search(r"[,;:]$", w):
            c += 3
        if re.search(r"[.!?…]$", w):
            c += 5
        if re.match(r"^\d+$", w.strip(".,!?")):
            c += 4 * len(w)  # numbers are spoken long
        ws.append(c)
    return ws


def caption_events(line_text, t0, dur, is_dialogue):
    """Estimate when each chunk is spoken (proportional to word length)."""
    chunks = chunk_line(line_text)
    words = [w for c in chunks for w in c]
    ws = word_weights(words)
    total = sum(ws)
    events, i, acc = [], 0, 0
    for ci, c in enumerate(chunks):
        start = t0 + dur * acc / total
        for _ in c:
            acc += ws[i]
            i += 1
        txt = " ".join(c)
        if is_dialogue:
            if ci == 0:
                txt = "\u201c" + txt
            if ci == len(chunks) - 1:
                txt = txt + "\u201d"
        events.append({"start": start, "text": txt, "dialogue": is_dialogue})
    return events


_CAP_CACHE = {}


def caption_image(text, dialogue):
    key = (text, dialogue)
    if key in _CAP_CACHE:
        return _CAP_CACHE[key]
    f = font(74)
    # *word* = highlight in yellow; dialogue entirely yellow
    parts = re.split(r"(\*[^*]+\*)", text)
    segs = []
    for p in parts:
        if not p:
            continue
        hl = p.startswith("*")
        segs.append((p.strip("*"), YELLOW if (hl or dialogue) else WHITE))
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    tw = sum(tmp.textlength(s, font=f) for s, _ in segs)
    pad = 40
    im = Image.new("RGBA", (int(tw) + pad * 2, 140), (0, 0, 0, 0))
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(im), ImageDraw.Draw(sh)
    x = pad
    for s, col in segs:
        ds.text((x + 3, 30 + 7), s, font=f, fill=(0, 0, 0, 170), stroke_width=9, stroke_fill=(0, 0, 0, 170))
        d.text((x, 30), s, font=f, fill=col, stroke_width=8, stroke_fill=(10, 10, 12))
        x += tmp.textlength(s, font=f)
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    sh.alpha_composite(im)
    _CAP_CACHE[key] = sh
    return sh


def place_caption(frame, ev, t):
    im = caption_image(ev["text"], ev["dialogue"])
    age = t - ev["start"]
    s = 0.86 + 0.14 * ease_out(age / 0.12)  # quick pop-in
    if s < 0.999:
        im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.BICUBIC)
    y = int(H * 0.73) - im.height // 2
    frame.alpha_composite(im, (W // 2 - im.width // 2, y))


# ------------------------------------------------------------------ camera motion
def moving_frame(base, t_shot, dur, motion):
    """base: 1080x1920 RGB PIL image. Push-in (default), punch-in, or hold, plus optional shake."""
    kind = motion.get("type", "push")
    p = t_shot / max(dur, 1e-3)
    if kind == "push":
        z = 1.0 + motion.get("amount", 0.07) * p
    elif kind == "pull":
        z = 1.0 + motion.get("amount", 0.07) * (1 - p)
    elif kind == "punch":
        z = 1.04 + 0.14 * (1 - ease_out(t_shot / 0.25))
    else:
        z = 1.0
    ox = oy = 0.0
    if motion.get("shake"):
        ox = math.sin(t_shot * 47) * 9 + math.sin(t_shot * 31) * 5
        oy = math.cos(t_shot * 41) * 9
        z = max(z, 1.03)
    cw, ch = W / z, H / z
    cx, cy = W / 2 + ox + motion.get("pan_x", 0) * p, H / 2 + oy + motion.get("pan_y", 0) * p
    cx = min(max(cx, cw / 2), W - cw / 2)  # keep the crop window inside the image
    cy = min(max(cy, ch / 2), H - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    return base.resize((W, H), Image.BILINEAR, box=box)


def dim_blur(img, amount=0.35, blur=10):
    im = img.filter(ImageFilter.GaussianBlur(blur))
    return Image.blend(im, Image.new("RGB", im.size, (10, 8, 25)), amount)
