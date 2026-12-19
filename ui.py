"""
ui.py
-----
All console styling and animation for SmartPower (standard library + pandas only).

  * 24-bit gradient colours, bold/dim styles, rounded boxes and tables
  * animated banner, typing effect, spinner, progress and meter bars
  * `say` - a drop-in replacement for print() that colours messages by meaning

Animations/colours switch themselves OFF when output is not a real terminal
(for example piped to a file or captured by tests) or when the environment
variable SMARTPOWER_PLAIN=1 / NO_COLOR is set. Plain mode prints the same text
without escape codes or delays.
"""
import builtins
import itertools
import os
import re
import sys
import threading
import time
from contextlib import contextmanager

import pandas as pd

try:  # make sure box-drawing characters work on Windows consoles
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass
if os.name == "nt":
    os.system("")  # enables ANSI escape sequences in Windows terminals

_raw_print = builtins.print
RESET = "\033[0m"
STYLES = {"bold": "1", "dim": "2", "italic": "3", "red": "31", "green": "32", "yellow": "33",
          "blue": "34", "magenta": "35", "cyan": "36", "white": "37", "gray": "90",
          "bred": "91", "bgreen": "92", "byellow": "93", "bblue": "94", "bmagenta": "95", "bcyan": "96"}
ANSI_RE = re.compile(r"(\033\[[0-9;]*m)")
SPINNER_FRAMES = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"
BANNER_ART = [
    r" ____                       _   ____                        ",
    r"/ ___| _ __ ___   __ _ _ __| |_|  _ \ _____      _____ _ __ ",
    r"\___ \| '_ ` _ \ / _` | '__| __| |_) / _ \ \ /\ / / _ \ '__|",
    r" ___) | | | | | | (_| | |  | |_|  __/ (_) \ V  V /  __/ |   ",
    r"|____/|_| |_| |_|\__,_|_|   \__|_|   \___/ \_/\_/ \___|_|   ",
]
CELL_COLORS = {"High": "bred", "Normal": "bgreen", "Low": "bblue",
               "Essential": "bmagenta", "Important": "byellow", "Optional": "bcyan",
               "synthetic": "yellow", "real": "green", "imported": "cyan",
               "test (unseen)": "cyan", "training": "gray"}
GRADIENT_START, GRADIENT_END = (0, 220, 255), (200, 90, 255)  # cyan -> violet


def fancy():
    """True when we are talking to a real terminal that can show colour and animation."""
    if os.environ.get("NO_COLOR") or os.environ.get("SMARTPOWER_PLAIN"):
        return False
    try:
        return sys.stdout.isatty()
    except Exception:
        return False


def paint(text, *styles):
    if not fancy() or not styles:
        return text
    codes = ";".join(STYLES[s] for s in styles)
    return f"\033[{codes}m{text}{RESET}"


def visible_len(text):
    return len(ANSI_RE.sub("", text))


def _lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(text, start=GRADIENT_START, end=GRADIENT_END, bold=False):
    if not fancy():
        return text
    last = max(len(text) - 1, 1)
    prefix = "\033[1m" if bold else ""
    return "".join(f"{prefix}\033[38;2;{r};{g};{b}m{ch}" for i, ch in enumerate(text)
                   for r, g, b in [_lerp(start, end, i / last)]) + RESET


def _pause(seconds):
    if fancy():
        time.sleep(seconds)


# --------------------------------------------------------------------------
# Smart print: colours lines according to their meaning
# --------------------------------------------------------------------------
_RED = ("invalid", "please", "file not found", "something went wrong", "could not", "value must",
        "input cannot", "readings cannot", "the file could", "an appliance with", "another appliance")
_YELLOW = ("warning", "[!]", "notice", "important", "note:", "note ", "***", "no ", "not enough",
           "there is no", "this plan is a planning aid")


def _style_line(line):
    if "\033" in line or not line.strip():
        return line
    indent = line[:len(line) - len(line.lstrip())]
    text = line.strip()
    low = text.lower()
    numbered = re.match(r"^(\d+)\.(\s+)(.*)$", text)
    if numbered:
        return indent + paint(numbered.group(1) + ".", "bcyan", "bold") + numbered.group(2) + paint(numbered.group(3), "white")
    if text.startswith("Why:"):
        return indent + paint("Why:", "bcyan") + text[4:]
    if low.startswith("reliability:"):
        color = "bgreen" if "good" in low else "byellow" if "moderate" in low else "bred"
        return indent + paint(text, color, "bold")
    if "limits respected: yes" in low:
        return indent + paint(text, "bgreen", "bold")
    if low.startswith(("no changes", "(")):
        return indent + paint(text, "gray")
    if low.startswith(_RED):
        return indent + paint(text, "bred")
    if low.startswith(_YELLOW):
        return indent + paint(text, "byellow")
    if len(text) < 110 and re.search(r"\b(saved|added|deleted|updated|removed|imported|created)\b", low):
        return indent + paint(text, "bgreen")
    return line


def say(*args, **kwargs):
    """Drop-in print() that colours messages. Behaves exactly like print() in plain mode."""
    if not fancy() or kwargs.get("file") not in (None, sys.stdout):
        return _raw_print(*args, **kwargs)
    sep = kwargs.pop("sep", " ")
    text = sep.join(str(a) for a in args)
    return _raw_print("\n".join(_style_line(line) for line in text.split("\n")), **kwargs)


def prompt(text):
    """Styled input prompt (keeps leading blank lines)."""
    lead = text[:len(text) - len(text.lstrip("\n"))]
    body = text[len(lead):]
    if not fancy():
        return text
    return lead + paint("  ▸ ", "bcyan", "bold") + paint(body.lstrip(), "white", "bold")


# --------------------------------------------------------------------------
# Animations
# --------------------------------------------------------------------------
def typewriter(text, delay=0.012, style=None, end="\n"):
    """Type text one character at a time (instant in plain mode)."""
    if not fancy():
        _raw_print(text, end=end)
        return
    delay = min(delay, 1.6 / max(len(text), 1))
    parts = ANSI_RE.split(text)
    for part in parts:
        if ANSI_RE.fullmatch(part):
            sys.stdout.write(part)
            continue
        for ch in part:
            sys.stdout.write((f"\033[{STYLES[style]}m{ch}{RESET}" if style else ch))
            sys.stdout.flush()
            time.sleep(delay)
    sys.stdout.write(end)
    sys.stdout.flush()


@contextmanager
def spinner(message, min_seconds=0.9):
    """Animated spinner while a block of work runs."""
    if not fancy():
        _raw_print(f"  {message}...")
        yield
        return
    stop = threading.Event()

    def spin():
        for frame in itertools.cycle(SPINNER_FRAMES):
            if stop.is_set():
                break
            sys.stdout.write(f"\r  {paint(frame, 'bcyan', 'bold')} {paint(message, 'white')}")
            sys.stdout.flush()
            time.sleep(0.08)

    started = time.time()
    worker = threading.Thread(target=spin, daemon=True)
    worker.start()
    try:
        yield
    except BaseException:
        stop.set()
        worker.join()
        sys.stdout.write("\r" + " " * (visible_len(message) + 8) + "\r")
        raise
    remaining = min_seconds - (time.time() - started)
    if remaining > 0:
        time.sleep(remaining)
    stop.set()
    worker.join()
    sys.stdout.write("\r" + " " * (visible_len(message) + 8) + "\r")
    _raw_print(f"  {paint('✔', 'bgreen', 'bold')} {message} {paint('done', 'gray')}")


def progress(label, seconds=0.9, width=30):
    """Animated progress bar (no output in plain mode)."""
    if not fancy():
        return
    for step in range(width + 1):
        fill = "█" * step + "░" * (width - step)
        sys.stdout.write(f"\r  {paint(label, 'white')} {gradient(fill)} {int(step / width * 100):3d}%")
        sys.stdout.flush()
        time.sleep(seconds / width)
    sys.stdout.write("\r" + " " * (visible_len(label) + width + 12) + "\r")
    sys.stdout.flush()


# --------------------------------------------------------------------------
# Layout: banner, headers, menus, subtitles
# --------------------------------------------------------------------------
def banner():
    if not fancy():
        _raw_print("\n========================================")
        _raw_print("          SMARTPOWER AI SYSTEM")
        _raw_print("     Intelligent Energy Management")
        _raw_print("========================================")
        return
    _raw_print()
    for index, line in enumerate(BANNER_ART):
        start = _lerp(GRADIENT_START, GRADIENT_END, index / len(BANNER_ART))
        end = _lerp(GRADIENT_START, GRADIENT_END, min((index + 2) / len(BANNER_ART), 1))
        _raw_print("  " + gradient(line, start, end, bold=True))
        time.sleep(0.09)
    _raw_print()
    typewriter("  " + paint("◆ ", "bmagenta") + "Intelligent Energy Management",
               delay=0.02, style="bold")
    typewriter("  " + paint("◆ ", "bcyan") + "Predict  ·  Detect  ·  Optimize",
               delay=0.015, style="gray")
    _raw_print()
    progress("Initialising AI engines", 1.2)
    _raw_print(f"  {paint('✔', 'bgreen', 'bold')} {paint('Linear Regression', 'white')}   "
               f"{paint('✔', 'bgreen', 'bold')} {paint('Decision Tree', 'white')}   "
               f"{paint('✔', 'bgreen', 'bold')} {paint('Knapsack Planner', 'white')}")


def header(title, width=62):
    """Rounded title box shown at the top of each section."""
    inner = width - 2
    label = title.center(inner)
    _raw_print()
    _raw_print("  " + gradient("╭" + "─" * inner + "╮", bold=True))
    _raw_print("  " + gradient("│", bold=True) + (gradient(label, bold=True) if fancy() else label) + gradient("│", bold=True))
    _raw_print("  " + gradient("╰" + "─" * inner + "╯", bold=True))


def subtitle(text):
    """Section subtitle inside a feature screen (plain text in plain mode)."""
    if not fancy():
        _raw_print("\n  " + text)
        return
    _raw_print("\n  " + paint("▌", "bmagenta", "bold") + " " + paint(text, "bcyan", "bold"))


def menu(items, width=52):
    """Main menu: items are (key, icon, label)."""
    if not fancy():
        _raw_print()
        for key, _icon, label in items:
            _raw_print(f"{key:>2}. {label}")
        _raw_print()
        return
    _raw_print()
    _raw_print("  " + gradient("╭" + "─" * (width - 2) + "─", bold=True))
    last = max(len(items) - 1, 1)
    for index, (key, icon, label) in enumerate(items):
        color = _lerp(GRADIENT_START, GRADIENT_END, index / last)
        r, g, b = color
        number = f"\033[1;38;2;{r};{g};{b}m{key:>2}{RESET}"
        border = f"\033[38;2;{r};{g};{b}m│{RESET}"
        _raw_print(f"  {border} {number}  {icon}  {paint(label, 'white')}")
        time.sleep(0.025)
    _raw_print("  " + gradient("╰" + "─" * (width - 2) + "─", bold=True))
    _raw_print()


# --------------------------------------------------------------------------
# Tables and charts
# --------------------------------------------------------------------------
def _format_cell(value):
    if isinstance(value, float):
        return f"{value:,.2f}"
    return str(value)


def table(df, indent="  "):
    """Bordered table with colour-coded categories (floats shown with 2 decimals)."""
    if df.empty:
        _raw_print(indent + paint("(no rows)", "gray"))
        return
    headers = [str(c) for c in df.columns]
    numeric = [pd.api.types.is_numeric_dtype(df[c]) and not pd.api.types.is_bool_dtype(df[c]) for c in df.columns]
    rows = [[_format_cell(v) for v in row] for row in df.itertuples(index=False, name=None)]
    widths = [max([len(h)] + [len(r[i]) for r in rows]) for i, h in enumerate(headers)]

    def align(text, index):
        return text.rjust(widths[index]) if numeric[index] else text.ljust(widths[index])

    def rule(left, mid, right):
        return indent + paint(left + mid.join("─" * (w + 2) for w in widths) + right, "gray")

    bar = paint("│", "gray")
    _raw_print(rule("╭", "┬", "╮"))
    _raw_print(indent + bar + bar.join(" " + paint(align(h, i), "bcyan", "bold") + " " for i, h in enumerate(headers)) + bar)
    _raw_print(rule("├", "┼", "┤"))
    for row in rows:
        cells = []
        for i, text in enumerate(row):
            padded = align(text, i)
            color = CELL_COLORS.get(text)
            cells.append(" " + (paint(padded, color, "bold") if color else padded) + " ")
        _raw_print(indent + bar + bar.join(cells) + bar)
    _raw_print(rule("╰", "┴", "╯"))


def _bar_color(fraction):
    if fraction < 0.7:
        return "bgreen"
    return "byellow" if fraction < 0.9 else "bred"


def bars(items, unit="", width=30):
    """Horizontal bar chart. items = [(label, value), ...]. Rows reveal one by one."""
    items = [(str(label)[:22], float(value)) for label, value in items]
    if not items:
        return
    top = max(value for _, value in items) or 1.0
    label_width = max(len(label) for label, _ in items)
    for label, value in items:
        filled = int(round(value / top * width))
        fill = gradient("█" * filled) + paint("░" * (width - filled), "gray")
        _raw_print(f"  {label.ljust(label_width)} {fill} {value:,.2f} {unit}".rstrip())
        _pause(0.05)


def meter(label, used, total, unit="", width=26):
    """A single gauge bar that fills up (green < 70%, yellow < 90%, red above)."""
    fraction = 0 if total <= 0 else min(used / total, 1.0)
    filled = int(round(fraction * width))
    text = f"{used:,.2f}/{total:,.2f} {unit} ({fraction * 100:.0f}%)" if unit == "kWh" else \
        f"{used:,.0f}/{total:,.0f} {unit} ({fraction * 100:.0f}%)"
    color = _bar_color(fraction)
    if fancy():
        for step in range(filled + 1):
            sys.stdout.write(f"\r  {label:<10} " + paint("█" * step, color) + paint("░" * (width - step), "gray"))
            sys.stdout.flush()
            time.sleep(0.012)
        sys.stdout.write(" " + text + "\n")
        sys.stdout.flush()
    else:
        _raw_print(f"  {label:<10} " + "█" * filled + "░" * (width - filled) + " " + text)


def sparkline(values):
    """Tiny trend chart such as ▁▂▅▇█."""
    values = [float(v) for v in values]
    if not values:
        return ""
    low, high = min(values), max(values)
    span = (high - low) or 1.0
    text = "".join("▁▂▃▄▅▆▇█"[int((v - low) / span * 7)] for v in values)
    return gradient(text) if fancy() else text
