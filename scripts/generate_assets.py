"""
Generate AlterPerks brand assets (app icon, adaptive icon, splash, favicon,
notification icon) from the palette defined in the skill doc.

Brand palette:
  Primary Green  #00A54F
  Dark           #1D1D1B
  Gold Coin      #FFD700
  White          #FFFFFF

Design: gold coin with an embossed "P" sits above an "AlterPerks" wordmark on
a solid primary-green field. Notification icon is monochrome white-on-transparent
per the Android spec; the system recolors it at runtime.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# --- palette ---------------------------------------------------------------
GREEN = (0, 165, 79, 255)
DARK = (29, 29, 27, 255)
GOLD = (255, 215, 0, 255)
GOLD_SHADOW = (199, 159, 0, 255)
WHITE = (255, 255, 255, 255)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"
OUT.mkdir(parents=True, exist_ok=True)


def load_font(size: int, *, bold: bool = True) -> ImageFont.FreeTypeFont:
    """Pick the heaviest available sans-serif on Windows, fall back gracefully."""
    candidates_bold = [
        r"C:\Windows\Fonts\seguibl.ttf",      # Segoe UI Black (heaviest)
        r"C:\Windows\Fonts\segoeuib.ttf",     # Segoe UI Bold
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\seguisb.ttf",      # Segoe UI Semibold (last resort)
        r"C:\Windows\Fonts\Arial.ttf",
    ]
    candidates_regular = [
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\Arial.ttf",
    ]
    for p in (candidates_bold if bold else candidates_regular):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            continue
    return ImageFont.load_default()


def draw_coin(draw: ImageDraw.ImageDraw, cx: int, cy: int, r: int, *, letter: str = "P") -> None:
    """Gold coin with a soft bottom-right shadow ring and a centered dark P."""
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=GOLD_SHADOW)  # depth ring
    inset = max(2, r // 22)
    draw.ellipse((cx - r + inset, cy - r + inset, cx + r - inset, cy + r - inset), fill=GOLD)

    # centered letter
    font = load_font(int(r * 1.25))
    bbox = draw.textbbox((0, 0), letter, font=font, anchor="mm")
    # anchor="mm" means middle-middle, so bbox is centered on the anchor already.
    draw.text((cx, cy + int(r * 0.04)), letter, font=font, fill=DARK, anchor="mm")


def add_soft_shadow(img: Image.Image, *, blur: int = 24, offset_y: int = 10,
                     opacity: int = 110) -> Image.Image:
    """Return img with a drop shadow composited beneath it."""
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    alpha = img.split()[-1]
    dark = Image.new("RGBA", img.size, (0, 0, 0, opacity))
    shadow.paste(dark, (0, offset_y), alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(blur))
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out = Image.alpha_composite(out, shadow)
    out = Image.alpha_composite(out, img)
    return out


def build_logo_layer(size: int, *, with_wordmark: bool, wordmark_color=WHITE) -> Image.Image:
    """Coin + (optional) wordmark on a transparent canvas of given size."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    if with_wordmark:
        coin_r = int(size * 0.20)
        coin_cy = int(size * 0.34)
    else:
        coin_r = int(size * 0.30)
        coin_cy = size // 2

    draw_coin(draw, size // 2, coin_cy, coin_r)

    if with_wordmark:
        # Heavier + larger wordmark so it reads on a 48dp home-screen icon.
        font = load_font(int(size * 0.17))
        # Slight negative letter spacing by rendering twice with a small horizontal
        # nudge — simulates tracking tighter than the default font metrics.
        draw.text((size // 2, int(size * 0.73)), "AlterPerks",
                  font=font, fill=wordmark_color, anchor="mm",
                  stroke_width=max(1, size // 400), stroke_fill=wordmark_color)

    return add_soft_shadow(canvas, blur=max(8, size // 60),
                           offset_y=max(3, size // 180), opacity=90)


# --- outputs ---------------------------------------------------------------

def write_icon_1024() -> None:
    """Solid-green master icon with coin + wordmark."""
    size = 1024
    bg = Image.new("RGBA", (size, size), GREEN)
    fg = build_logo_layer(size, with_wordmark=True)
    out = Image.alpha_composite(bg, fg)
    out.convert("RGB").save(OUT / "icon.png", "PNG", optimize=True)
    print("wrote icon.png         ", OUT / "icon.png")


def write_adaptive_icon_1024() -> None:
    """Android adaptive foreground: coin + wordmark inside the 66% safe zone."""
    size = 1024
    # Adaptive icons: only the central circle of radius ~size*0.33 is always visible.
    # We shrink the content a bit to stay safe, and leave the rest transparent.
    inner = int(size * 0.66)
    layer = build_logo_layer(inner, with_wordmark=True)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(layer, ((size - inner) // 2, (size - inner) // 2), layer)
    out.save(OUT / "adaptive-icon.png", "PNG", optimize=True)
    print("wrote adaptive-icon.png", OUT / "adaptive-icon.png")


def write_splash() -> None:
    """1284×2778 portrait splash, green bg, centered logo."""
    w, h = 1284, 2778
    bg = Image.new("RGBA", (w, h), GREEN)
    logo = build_logo_layer(900, with_wordmark=True)
    bg.paste(logo, ((w - 900) // 2, (h - 900) // 2), logo)
    bg.convert("RGB").save(OUT / "splash.png", "PNG", optimize=True)
    print("wrote splash.png       ", OUT / "splash.png")


def write_favicon() -> None:
    """48×48 web favicon — simplified: green bg with a gold P."""
    size = 48
    bg = Image.new("RGBA", (size, size), GREEN)
    draw = ImageDraw.Draw(bg)
    draw_coin(draw, size // 2, size // 2, int(size * 0.38))
    bg.convert("RGB").save(OUT / "favicon.png", "PNG", optimize=True)
    print("wrote favicon.png      ", OUT / "favicon.png")


def write_notification_icon() -> None:
    """96×96 monochrome white-on-transparent. Android recolors it at runtime.

    Uses a filled circle with a transparent "P" cut-out (inverse mask) so that
    when tinted it remains legible.
    """
    size = 96
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    r = int(size * 0.42)
    cx = cy = size // 2
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE)

    # Cut out the P by drawing it transparent on a separate mask.
    mask = Image.new("L", (size, size), 0)
    mdraw = ImageDraw.Draw(mask)
    font = load_font(int(size * 0.55))
    mdraw.text((cx, cy + 2), "P", font=font, fill=255, anchor="mm")

    arr = canvas.load()
    mask_px = mask.load()
    for y in range(size):
        for x in range(size):
            if mask_px[x, y] > 128:
                arr[x, y] = (0, 0, 0, 0)

    canvas.save(OUT / "notification-icon.png", "PNG", optimize=True)
    print("wrote notification-icon.png", OUT / "notification-icon.png")


if __name__ == "__main__":
    write_icon_1024()
    write_adaptive_icon_1024()
    write_splash()
    write_favicon()
    write_notification_icon()
    print("\nAll assets written to", OUT)
