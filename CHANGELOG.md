# Changelog

Vsechny dulezite zmeny projektu Moodloviny.

## [1.1.0] - 2026-09-14

### Pridano

- Studijni rezimy: napoveda, vysvetleni a kontrola vlastni odpovedi.
- Strukturovane AI odpovedi, ukazatel jistoty a bezpecny limit automatickeho vyplneni.
- Stav pozadavku, srozumitelne chyby a opakovani primo u otazky.
- Omezeni a rucni mazani historie, automaticke testy a CI.

### Zmeneno

- API klice se ukladaji pouze lokalne a cache pouziva jen jejich hashovany otisk.
- Claude pouziva nativni Anthropic Messages API.
- Seznam modelu se pouze nacte; automaticky se uz neposilaji placene testy na kazdy model.
- Obrazky se pred odeslanim zmensi a komprimuji.

### Opraveno

- XSS pri zobrazeni odpovedi, nefunkcni prepinac timeoutu a chybny odkaz v popupu.
- TypeScript a lint chyby, zranitelne vyvojove zavislosti a potlacena build varovani.

## [1.0.0] - 2026-04-15

### Pridano

- Nove logo a sjednocena identita Moodloviny.
- Podpora provideru OpenAI, Gemini, Claude a OpenRouter.
- Doporucene modely primo v popupu podle zvoleneho providera.
- OpenRouter razeni modelu: nejdriv zdarma, potom placene.
- Lepsi UX popupu: rychlejsi nacitani modelu, lokalni cache, jasnejsi texty.

### Zmeneno

- Aktualizovane README pro bezne uzivatele.
- Aktualizovane modely a doporuceni k dubnu 2026.
- Vycistene historicke reference a stary branding.

### Opraveno

- Opravy textu a preklepu v popupu a dokumentaci.
- Stabilnejsi fallback seznam modelu pri vypadcich API.
