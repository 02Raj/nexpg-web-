"""Build the 7-part RunMyPG Instagram Reel series."""

from __future__ import annotations

import asyncio
import subprocess
from pathlib import Path

import edge_tts
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
W, H = 1080, 1920
BG = (15, 61, 50)
BG2 = (10, 42, 35)
GOLD = (232, 160, 74)
WHITE = (255, 255, 255)
MUTED = (196, 214, 206)
VOICE = "hi-IN-SwaraNeural"

FONT_BOLD = r"C:\Windows\Fonts\Nirmala.ttc"
FONT_REG = r"C:\Windows\Fonts\Nirmala.ttc"

REELS = [
    {
        "file": "01-month-end-pending-rent.mp4",
        "part": "1/7",
        "voice": "महीने का आखिर। अठारह किरायेदार। सात का किराया अभी बाकी। डायरी, एक्सेल, व्हाट्सऐप। लिस्ट कहाँ है? अगर ये आपका महीना है, ये सीरीज़ आपके लिए है।",
        "scenes": [
            ["Month end."],
            ["18 tenants.", "7 rent pending."],
            ["Diary. Excel. WhatsApp."],
            ["List kahan hai?"],
            ["Follow.", "Part 2: khaali bed."],
        ],
    },
    {
        "file": "02-empty-bed-lost-rent.mp4",
        "part": "2/7",
        "voice": "जो बेड खाली है, उसका किराया इस महीने नहीं आएगा। पहले ये दिखना चाहिए: कौन सी बेड खाली है। घूम के गिनना बंद करो।",
        "scenes": [
            ["Khaali bed."],
            ["Iska rent is mahine", "nahi aayega."],
            ["Pehle dikhna chahiye:", "kaunsi bed empty hai."],
            ["Follow.", "Part 3: bhej diya."],
        ],
    },
    {
        "file": "03-whatsapp-bhej-diya.mp4",
        "part": "3/7",
        "voice": "व्हाट्सऐप पर लिखा है: भेज दिया। लेकिन पेड और पेंडिंग की लिस्ट कहीं नहीं। रिमाइंडर तभी काम करता है, जब पहले लिस्ट साफ़ हो। मैसेज तैयार हो सकता है। भेजते आप हो, रिव्यू करके।",
        "scenes": [
            ["\"Bhej diya.\""],
            ["WhatsApp pe hai.", "Paid / pending list", "kahin nahi."],
            ["Reminder tabhi kaam karta hai,", "jab list clear ho."],
            ["Message ready ho sakta hai.", "Send aap review karke."],
            ["Follow.", "Part 4: electricity."],
        ],
    },
    {
        "file": "04-electricity-andaza.mp4",
        "part": "4/7",
        "voice": "सब मीटर है तो अंदाज़ा मत लगाओ। पिछली रीडिंग। आज की रीडिंग। रेट। यूनिट गुणा रेट, उसी किरायेदार के बिल में जुड़ता है। झगड़ा यहीं खत्म होता है।",
        "scenes": [
            ["Sub-meter hai?", "Andaza mat lagao."],
            ["Previous reading", "Current reading", "Rate"],
            ["Units x rate =", "us tenant ke bill mein"],
            ["Follow.", "Part 5: deposit."],
        ],
    },
    {
        "file": "05-deposit-checkout.mp4",
        "part": "5/7",
        "voice": "किरायेदार जा रहा है। डिपॉज़िट कहाँ लिखा है? किराया अलग चीज़ है। डिपॉज़िट अलग। चेकआउट पर बहस मत होने दो। रिकॉर्ड पहले से साफ़ होना चाहिए।",
        "scenes": [
            ["Tenant ja raha hai."],
            ["Deposit kahan likha hai?"],
            ["Rent alag.", "Deposit alag."],
            ["Checkout pe argument", "mat hone do."],
            ["Follow.", "Part 6: caretaker."],
        ],
    },
    {
        "file": "06-caretaker-rent.mp4",
        "part": "6/7",
        "voice": "केयरटेकर बेड देख सकता है। चेक इन, चेक आउट, मरम्मत। लेकिन किराया, पेमेंट और खर्च मालिक के पास रहते हैं। भरोसा यहीं से शुरू होता है।",
        "scenes": [
            ["Caretaker beds", "dekh sakta hai."],
            ["Check-in. Check-out.", "Repair."],
            ["Rent, payment, expense", "owner ke paas."],
            ["Follow.", "Part 7: 5 checks."],
        ],
    },
    {
        "file": "07-five-checks-one-login.mp4",
        "part": "7/7",
        "voice": "महीने के आखिर पाँच चेक। खाली बेड। पेंडिंग किराया। पार्ट पेमेंट। बिजली की रीडिंग। डिपॉज़िट रिफंड। रन माई पीजी इन पाँचों को एक ओनर लॉगिन पर रखता है। वेब और एंड्रॉइड। फ्री टू यूज़। लिंक बायो में है।",
        "scenes": [
            ["Month-end 5 check"],
            ["1. Empty bed", "2. Pending rent", "3. Part payment"],
            ["4. Electricity reading", "5. Deposit refund"],
            ["RunMyPG.", "Free to use.", "Link in bio."],
        ],
    },
]


def font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size=size, index=0)


def wrap_center(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = word if not current else f"{current} {word}"
        if draw.textlength(trial, font=fnt) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines or [text]


def render_scene(part: str, lines: list[str], scene_idx: int, scene_count: int) -> Image.Image:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    draw.rectangle((0, 0, W, 18), fill=GOLD)
    draw.rectangle((0, H - 18, W, H), fill=GOLD)

    chip = font(36)
    draw.rounded_rectangle((72, 88, 430, 168), radius=28, fill=BG2)
    draw.text((96, 108), f"PG Owner  {part}", font=chip, fill=GOLD)

    title = font(78)
    body_lines: list[str] = []
    for line in lines:
        body_lines.extend(wrap_center(draw, line, title, 900))

    total_h = len(body_lines) * 104
    y = (H - total_h) // 2 - 20
    for line in body_lines:
        tw = draw.textlength(line, font=title)
        draw.text(((W - tw) / 2, y), line, font=title, fill=WHITE)
        y += 104

    brand = font(34, bold=False)
    label = "RunMyPG"
    bw = draw.textlength(label, font=brand)
    draw.text(((W - bw) / 2, H - 160), label, font=brand, fill=MUTED)

    bar_w = 720
    bar_x = (W - bar_w) // 2
    bar_y = H - 96
    draw.rounded_rectangle((bar_x, bar_y, bar_x + bar_w, bar_y + 12), radius=6, fill=BG2)
    fill = int(bar_w * ((scene_idx + 1) / scene_count))
    draw.rounded_rectangle((bar_x, bar_y, bar_x + fill, bar_y + 12), radius=6, fill=GOLD)
    return img


async def save_voice(text: str, path: Path) -> None:
    communicate = edge_tts.Communicate(text, VOICE, rate="-8%")
    await communicate.save(str(path))


def audio_duration(ffmpeg: str, audio: Path) -> float:
    probe = subprocess.run(
        [ffmpeg, "-i", str(audio)],
        capture_output=True,
        text=True,
        check=False,
    )
    for line in probe.stderr.splitlines():
        if "Duration:" in line:
            stamp = line.split("Duration:")[1].split(",")[0].strip()
            h, m, s = stamp.split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    raise RuntimeError(f"Could not read duration for {audio}")


def build_reel(reel: dict, ffmpeg: str) -> Path:
    work = ROOT / "_work" / reel["file"].replace(".mp4", "")
    work.mkdir(parents=True, exist_ok=True)
    audio = work / "voice.mp3"
    asyncio.run(save_voice(reel["voice"], audio))
    duration = audio_duration(ffmpeg, audio)
    scenes = reel["scenes"]
    scene_dur = max(duration / len(scenes), 1.6)
    total = scene_dur * len(scenes)

    frames: list[Path] = []
    for i, lines in enumerate(scenes):
        frame = work / f"scene_{i:02d}.png"
        render_scene(reel["part"], lines, i, len(scenes)).save(frame)
        frames.append(frame)

    concat = work / "concat.txt"
    with concat.open("w", encoding="utf-8") as fh:
        for frame in frames:
            fh.write(f"file '{frame.as_posix()}'\n")
            fh.write(f"duration {scene_dur:.3f}\n")
        fh.write(f"file '{frames[-1].as_posix()}'\n")

    silent = work / "silent.mp4"
    subprocess.run(
        [
            ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(concat),
            "-vf", "fps=30,format=yuv420p", "-t", f"{total:.3f}",
            str(silent),
        ],
        check=True,
        capture_output=True,
    )

    out = ROOT / reel["file"]
    subprocess.run(
        [
            ffmpeg, "-y", "-i", str(silent), "-i", str(audio),
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac",
            "-shortest", "-movflags", "+faststart", str(out),
        ],
        check=True,
        capture_output=True,
    )
    return out


def main() -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    for reel in REELS:
        path = build_reel(reel, ffmpeg)
        print(path.name)


if __name__ == "__main__":
    main()
