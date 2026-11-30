# Shiksha Voice — Demo Script (≤ 3:00)

Record on a phone screen-record OR desktop Chrome. Open the live URL **https://shiksha-voice.vercel.app** on Chrome (Android works best). Use `?mute=0` (real voice) for the recording, or `?demo=1` for a clean scripted take if recognition misbehaves on the day. **The README says demo mode uses scripted input.**

**Tips:** Chrome on Android · volume max · quiet room · speak slowly · do one dry run first.

---

## 0:00 – 0:20  Hook

> **Say:** *"Riya, Class 9, Hindi-medium government school. Textbook samajh nahi aaya — aur puchhe kisse? Baap-maa nahi jaante, dost busy hain."*

**Screen shows:** Riya's story + the ASER line: *"Fewer than half of Class 5 children in rural government schools can read a Class 2-level text (ASER 2024: 44.8%)."*

## 0:20 – 0:35  What it is

> **Say:** *"Yeh Shiksha Voice hai — bolke doubt pucho, aur seedha Hindi mein samjho. Na typing, na English keyboard."*

**Screen shows:** the app home — big saffron mic with **"दबाओ और बोलो"**, three example doubts you can tap, and the two subject tiles **विज्ञान** and **गणित**.

## 0:35 – 2:05  Live flow

Run through the core loop:

1. **Ask:** tap the big mic (or tap the "पौधे खाना कैसे बनाते हैं?" example) and say *"mujhe photosynthesis samajh nahi aaya"* → a right-aligned student bubble appears, then the **प्रकाश संश्लेषण** answer card with a green header strip and the "कक्षा 7 · विज्ञान" pill.
2. **Listen:** it speaks one big sentence at a time, synced and highlighted, with progress dots. Use the controls — **prev / pause–play / "पूरा पढ़ो"** — or say the follow-up chips out loud: *"उदाहरण दो"*.
3. **Example:** the tulsi-in-the-dark-room example card appears.
4. **Quiz:** say *"सवाल पूछो"* → the saffron quiz card (question + pulsing mic); answer *"oxygen"* → green check, **शाबाश!** and **+1 सितारा** (the star in the header pops to 1).
5. **Second doubt, different style:** *"bhaiya pythagoras wala formula kya hai"* → the blue **पाइथागोरस** card.
6. **Graceful handling:** say something off-topic → *"हम्म, यह टॉपिक अभी मेरी सूची में नहीं है…"* with the two subject tiles; it is quietly added to the teacher's list.
7. **Teacher view:** open the overflow menu (top-right) → **शिक्षक पृष्ठ** — *"एक नज़र में पता चलता है class kis topic pe confuse hai"* (top-topic bars + unmatched doubts).

**Screen shows:** each step live.

## 2:05 – 2:35  Why voice + why cheap phone

> **Say:** *"Voice ka matlab hai — English keyboard ki deewar toot gayi. Yeh ₹8-10k phone, patchy 4G pe chalata hai. Aur koi key nahi, koi sign-in nahi — open source."*

## 2:35 – 3:00  Impact + roadmap

> **Say:** *"~12 crore bacche government schools mein hain (UDISE+ 2024-25). Roadmap: aur topics, aur bhashay, offline ASR."*

**Screen shows:** the two numbers, then the **live URL (shiksha-voice.vercel.app) + repo URL** on screen.

---

## Two-column reference (what you say / what's on screen)

| Time | You say (Hinglish) | Screen shows |
|------|-------------------|--------------|
| 0:00 | "Riya, Class 9, Hindi-medium school — puchhe kisse?" | Riya story + ASER 44.8% line |
| 0:20 | "Shiksha Voice — bolke pucho, Hindi mein samjho" | App home, big mic "दबाओ और बोलो" + example doubts |
| 0:35 | "mujhe photosynthesis samajh nahi aaya" | प्रकाश संश्लेषण card (green) + live sentence |
| 1:20 | "उदाहरण दो" | tulsi example card |
| 1:40 | "सवाल पूछो" → "oxygen" | quiz + **शाबाश!** + +1 सितारा |
| 1:50 | "bhaiya pythagoras wala formula kya hai" | पाइथागोरस card (blue) |
| 2:00 | (off-topic) | "हम्म, यह टॉपिक अभी मेरी सूची में नहीं…" + subject tiles |
| 2:15 | "teacher view dekho" (overflow menu) | शिक्षक पृष्ठ: topic bars + unmatched list |
| 2:35 | "₹8-10k phone pe chal, koi key nahi, open source" | why-voice |
| 2:50 | "12 crore bacche (UDISE+), roadmap aur topics, offline ASR" | 12 cr + live URL + repo URL |
