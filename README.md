# Moodloviny

<div align="center">

<img src="public/icon.png" alt="Moodloviny logo" width="120">

<br><br>

<a href="https://github.com/greeenos/Moodloviny">
  <img src="https://img.shields.io/badge/⬇ Stáhnout-GitHub-black?logo=github&style=for-the-badge" alt="Stáhnout">
</a>

<br><br>

<img src="assets/10ba1a1a-31be-4fcf-b2ee-d4f0502751a3.gif" width="100%" alt="Demo">

</div>

---

> ⚠️ **Upozornění:** Používejte zodpovědně a v souladu s pravidly školy. Projekt je určen hlavně pro vzdělávací a testovací účely. Je přísně **ZAKÁZÁNO** využívat toto rozšíření k podvodu. Každý uživatel nese riziko sám na sebe.

---

## Co to je

Jednoduché rozšíření pro **Chrome / Brave / Operu / Edge**, které pomáhá s otázkami v Moodle pomocí AI.

Podporuje 4 poskytovatele:

| Poskytovatel     | Poznámka                | Tvar klíče |
| ---------------- | ----------------------- | ---------- |
| OpenAI           | Placené                 | `sk-…`     |
| Google Gemini    | Zdarma pro studenty     | `AIza…`    |
| Anthropic Claude | Placené                 | `sk-ant-…` |
| OpenRouter       | Zdarma i placené modely | `sk-or-…`  |

Endpointy, hlavičky a chybové hlášky všech čtyř se ověřují proti skutečným API (`npm run smoke`).

---

## Rychlý start

### 1. Stažení projektu

**Git (doporučeno)**

```bash
git clone https://github.com/greeenos/Moodloviny.git
cd Moodloviny
npm install
npm run build
```

**Bez Gitu a bez buildu** — stáhněte `moodloviny-*-chrome.zip` z [Releases](https://github.com/greeenos/Moodloviny/releases/latest) a rozbalte.

### 2. Instalace rozšíření

1. Otevřete `chrome://extensions/`
2. Zapněte **Vývojářský režim** (vpravo nahoře)
3. Klikněte **Načíst rozbalené**
4. Vyberte složku `.output/chrome-mv3` (po buildu), nebo rozbalenou složku ze zipu z Releases

Funguje v Chrome, Brave, Opeře i Edge.

> Doporučujeme si rozšíření připnout do lišty prohlížeče.

### 3. První nastavení

1. Klikněte na ikonu Moodloviny
2. Vložte **API klíč**: poskytovatel se podle tvaru klíče přepne sám (výjimkou je vlastní endpoint, pak ho vyberte ručně)
3. Vyberte **model**: seznam se načte přímo od poskytovatele
4. Tlačítkem **Ověřit model** pošlete jeden krátký testovací dotaz
5. Nastavení se **ukládá automaticky**

---

## Jak získat API klíč

| Poskytovatel     | Odkaz                                  |
| ---------------- | -------------------------------------- |
| OpenAI           | https://platform.openai.com/api-keys   |
| Google Gemini    | https://aistudio.google.com/app/apikey |
| Anthropic Claude | https://console.anthropic.com/api/keys |
| OpenRouter       | https://openrouter.ai/keys             |

---

## Jaký model vybrat

> Aktualizováno v září 2026 podle oficiálních katalogů. Modely a jejich dostupnost se mění rychle.

### OpenAI

| Model           | Použití                                  |
| --------------- | ---------------------------------------- |
| `gpt-6-astra`   | Nejvyšší kvalita                         |
| `gpt-5.6-sol`   | Výkonný model za nižší cenu než Astra    |
| `gpt-5.6-terra` | Nejlepší poměr kvality a ceny            |
| `gpt-5.6-luna`  | Nejlevnější varianta pro běžné požadavky |

### Google Gemini

| Model                    | Použití                                 |
| ------------------------ | --------------------------------------- |
| `gemini-3.1-pro-preview` | Nejvyšší kvalita, zatím ve fázi preview |
| `gemini-3.8-flash`       | Nejnovější rychlý univerzální model     |
| `gemini-3.5-flash-lite`  | Nejnižší cena a rychlá odezva           |

### Anthropic Claude

> Pro běžné testové otázky začněte modelem Sonnet 5. Fable a Opus dávají smysl jen tehdy, když chcete co nejvyšší kvalitu bez ohledu na cenu.

| Model              | Použití                            |
| ------------------ | ---------------------------------- |
| `claude-fable-5-1` | Nejvyšší dostupná kvalita          |
| `claude-opus-5`    | Velmi vysoká kvalita               |
| `claude-sonnet-5`  | Nejlepší poměr kvality a rychlosti |
| `claude-haiku-4-5` | Nejrychlejší a nejlevnější         |

### OpenRouter

Modely jsou v rozšíření řazené: nejdřív nejlepší **zdarma**, pak **placené**.

**Zdarma:**

| Model                                    | Poznámka                                 |
| ---------------------------------------- | ---------------------------------------- |
| `openrouter/free`                        | Automaticky vybere dostupný model zdarma |
| `thinkingmachines/inkling:free`          | Silný obecný multimodální model          |
| `inclusionai/ling-3.0-flash-vl:free`     | Rychlý model s podporou obrázků          |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | Silný model pro textové otázky           |
| `google/gemma-4-31b-it:free`             | Multimodální model od Googlu             |

**Placené:**

| Model                        |
| ---------------------------- |
| `anthropic/claude-fable-5.1` |
| `openai/gpt-6-astra`         |
| `anthropic/claude-opus-5`    |
| `openai/gpt-5.6-sol`         |
| `anthropic/claude-sonnet-5`  |
| `google/gemini-3.8-flash`    |

### Rychlé doporučení

| Situace          | Doporučený model                                            |
| ---------------- | ----------------------------------------------------------- |
| Nejvyšší kvalita | `gpt-6-astra`, `claude-fable-5-1`, `gemini-3.1-pro-preview` |
| Kvalita a cena   | `gpt-5.6-terra`, `gemini-3.8-flash`, `claude-sonnet-5`      |
| Nejnižší cena    | `gpt-5.6-luna`, `gemini-3.5-flash-lite`, `claude-haiku-4-5` |
| Zdarma           | `openrouter/free`, `thinkingmachines/inkling:free`          |

Zdroje: [OpenAI](https://developers.openai.com/api/docs/models), [Google Gemini](https://ai.google.dev/gemini-api/docs/models), [Anthropic Claude](https://platform.claude.com/docs/en/models/overview) a [OpenRouter](https://openrouter.ai/docs/guides/overview/models).

---

## Podporované typy otázek

| ✅ Podporováno                             | ❌ Nepodporováno                   |
| ------------------------------------------ | ---------------------------------- |
| Jedna správná odpověď (radio)              | Nahrávání souborů                  |
| Více správných odpovědí (checkbox)         | Některé složité interaktivní prvky |
| Rozbalovací seznam (select)                |                                    |
| Číselné pole                               |                                    |
| Textové pole                               |                                    |
| Delší text (Atto a jiné editory)           |                                    |
| Párování a řazení přes rozbalovací seznamy |                                    |
| Drag & drop do textu (ddwtos)              |                                    |

---

## Režimy

| Režim                    | Popis                                         |
| ------------------------ | --------------------------------------------- |
| **Automatické vyplnění** | Odpověď se zapíše rovnou do pole              |
| **Schránka**             | Odpověď se zkopíruje — vložte přes Ctrl/Cmd+V |
| **Otázka↔Odpověď**      | Přepínání textu otázky a odpovědi             |

## Studijní pomoc

| Režim                    | Popis                                        |
| ------------------------ | -------------------------------------------- |
| **Odpověď**              | Vrátí stručnou odpověď                       |
| **Nápověda bez řešení**  | Pomůže s postupem bez prozrazení výsledku    |
| **Řešení s vysvětlením** | Doplní krátké zdůvodnění                     |
| **Kontrola mé odpovědi** | Posoudí vyplněnou odpověď a dá zpětnou vazbu |

---

## Nastavení — přehled možností

| Možnost            | Popis                                                                              |
| ------------------ | ---------------------------------------------------------------------------------- |
| Endpoint           | Vlastní API URL (proxy, kompatibilní služba)                                       |
| Max tokeny         | Délka odpovědi (nejvýš 350; reasoning modely dostanou navíc rezervu na přemýšlení) |
| Konzole logů       | Výpis průběhu do konzole prohlížeče                                                |
| Indikace v nadpisu | Stav požadavku v titulku záložky                                                   |
| Indikace kurzoru   | Kurzor ukazuje, že se čeká na odpověď                                              |
| Timeout požadavku  | Požadavek se po 20 s zruší                                                         |
| Efekt psaní        | Odpověď se zobrazuje postupně jako psaní                                           |
| Efekt mouseover    | Aktivace po najetí myší na odpovědi                                                |
| Neomezené pokusy   | Rozšíření se po kliknutí nevypne                                                   |
| Uložit historii    | Lepší kontext, ale vyšší spotřeba tokenů                                           |
| Zahrnout obrázky   | Vhodné pro otázky s grafy a obrázky                                                |
| Kód aktivace       | Ruční ochrana — rozšíření se zapne jen po zadání kódu                              |
| Minimální jistota  | Při nízké jistotě se odpověď automaticky nevyplní                                  |

API klíč se ukládá pouze lokálně v profilu prohlížeče a nesynchronizuje se přes účet Google.

---

## Nejčastější problémy

### API klíč nefunguje

- Zkontrolujte, že je vložen celý klíč bez mezer
- Ověřte, že klíč není zrušený nebo bez kreditu
- Hláška poskytovatele (např. „invalid x-api-key“) se zobrazí v okně rozšíření tak, jak ji API vrátilo

### Nenačítají se modely

- Klíč je neplatný nebo chybí oprávnění
- Služba může mít dočasný výpadek
- U vlastního endpointu zkontrolujte URL

### Odpověď se nevyplní do pole

- Zkuste zapnout **Efekt mouseover**
- Nejdřív klikněte do pole, pak spusťte akci

---

## Pro vývojáře

### Build příkazy

```bash
npm run dev         # WXT dev režim, rozšíření se samo načte a obnovuje
npm run build       # plný build (prettier + lint + wxt build) -> .output/chrome-mv3
npm run fastBuild   # jen wxt build
npm run zip         # zip pro Releases / Chrome Web Store
npm run check       # formát, lint, typy, testy, build
npm run smoke       # živý test všech 4 API (klíče z OPENAI_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY, OPENROUTER_API_KEY)
```

### Struktura projektu

```
Moodloviny/
├── entrypoints/    # WXT vstupy: background, content script, popup
├── public/         # ikona a font
├── src/            # zdrojový kód (TypeScript)
│   ├── background/ # content script (logika otázek)
│   ├── popup/      # UI rozšíření
│   ├── service-worker/ # volání API poskytovatelů
│   └── shared/     # poskytovatelé, modely, zprávy mezi částmi
├── test/           # unit testy, smoke test API, testovací Moodle stránky
└── wxt.config.ts   # manifest a build
```

---

## Licence

MIT

## Příspěvky

Pull requesty jsou vítané.

---

## ☕ Podpořit projekt

Jakákoliv podpora chudého studenstva v těžkých dobách se počítá.

**USDC na Polygon síti:**

```
0x7E7d37CB49e34C62A4F299B74e784FfBEeb3050e
```

Díky moc! 🙏
