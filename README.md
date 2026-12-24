# Obvolávání – interaktivní portfolio demo

Veřejně prezentovatelná ukázka pracovního modulu pro evidenci kontaktů, výsledků hovorů a dalších aktivit. Projekt vznikl přepracováním pohovorového prototypu. Není to produkční CRM, oficiální systém žádné realitní společnosti ani nástroj pro skutečné volání.

Všechna jména, kontaktní údaje a případy jsou syntetické. Telefonní čísla jsou záměrně maskovaná a e-maily používají neodesílatelnou doménu `example.invalid`.

## Spuštění

Požadavky: Node.js 20+ a npm.

```bash
npm install
npm run dev
```

Kontroly:

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

## Co demo ukazuje

- Tři pohledy nad stejnými kontakty: „Nové kontakty“ pro dosud nezahájený Zásobník, „K řešení“ pro rozpracovanou práci a „Proces“ pro všechny procesní stavy. Nové kontakty lze kombinovaně filtrovat podle textu, lokality, nabídky, nemovitosti a zdroje a řadit podle data přidání.
- Detail nového kontaktu je pouze prohlížení; „Začít zpracovávat“ provede povolený přesun do „K provolání“ bez pokusu či automatického termínu. Potvrzení nabízí návrat k zásobníku nebo otevření v pracovní frontě.
- Primární frontu „Dnes / K řešení“ rozdělenou podle skutečného času na zmeškané, dnešní, pozdější a nenaplánované aktivity, se zvláštním počtem věcí vyžadujících zásah právě teď.
- Hledání podle kontaktu či nemovitosti a filtrování podle zdroje a stavu. Výběr zůstává zachovaný při přepnutí na Proces i po refreshi stejného tabu; aktivní filtry lze jednotlivě odebrat nebo zrušit všechny.
- Tmavý pracovní panel počítá naléhavost z celé aktivní fronty, ale „Otevřít první kontakt“ respektuje aktuální filtr a pořadí seznamu. Při prázdném naléhavém výběru nabídne návrat k celé frontě místo otevření kontaktu mimo výběr.
- Kontextový detail v pořadí důvod → kontext → hlavní akce → příští krok → historie.
- Záznam výsledku hovoru: nedovoláno, schůzka, ozvat se později nebo vyřadit.
- Viditelné potvrzení výsledku s novým stavem, přesným dalším krokem a volitelným návratem do fronty. Focus se vrátí na původní viditelný kontakt, nebo bezpečně na nadpis fronty, pokud už kontakt filtru neodpovídá.
- Formulář se zavře a úspěch ukáže pouze při doménou přijaté změně. Při uplynutí termínu ponechá rozepsané údaje a nabídne opravu; potvrzení vychází ze skutečného nového stavu v paměti, ne ze záměru uživatele ani ze záruky zápisu na disk.
- Samostatnou úpravu termínu aktivity bez skryté změny procesního stavu; koncové stavy novou aktivitu nepovolí.
- Potvrzení změny stavu, která zruší existující aktivitu, a dohledatelný zápis zrušení v historii.
- Kanban jako přehled procesu se všemi šesti stavy.
- Lokální pokračování scénáře po refreshi a bezpečný reset dema.

## Vizuální systém

Světlý motiv používá bílé `#FFFFFF` pozadí i obsah, lehce zapuštěný pás filtrů `#F5F6F4`, hover `#F2F2F3`, jemné oddělovače a hlavní text `#181818`. Jediná bílá hlavička sdružuje značku, oba pohledy, označení dema a přepínač motivu; reset je nenápadnou akcí u nadpisu pracovního obsahu. Nad bílým seznamem je jediný uhlový pracovní panel se skutečným globálním souhrnem a limetkovou akcí pro první naléhavý kontakt v aktuálním výběru. Tmavý motiv má samostatné tokeny s pozadím `#161616`, obsahem `#222222` a světlým textem `#F2F2F2`. Logo je monochromatické. Limetková `#DFFF3F` zůstává akcentem hlavních akcí a malého indikátoru výběru. Malinová označuje pouze prošlou aktivitu; jantarová hovor připravený nyní nebo chybějící další krok; zelená patří skutečnému úspěchu. Budoucí plán a běžné procesní štítky zůstávají neutrální. Přepínač motivu respektuje uloženou nebo systémovou preferenci před hydratací. Přepnutí funguje i při blokovaném zápisu do úložiště, jen se pak volba nemusí zachovat po refreshi.

Tlačítka sdílejí zaoblení, horní odlesk, vnitřní hranu a měkký stín. Primární limetkové tlačítko má jemný gradient a v pracovním panelu tmavou plošku se šipkou; hlavní krok v detailu zůstává grafitový s bílým textem. Sekundární akce má světle modelovaný povrch, doplňková je textová. Destruktivní potvrzení má tmavší obrys, výstražnou ikonu a konkrétní následek v popisku, nikdy limetkovou výplň. Barevné časové významy mají vlastní tokeny oddělené od chyby formuláře, výsledku procesu a destruktivního potvrzení. Globální počet práce právě teď se počítá z celé aktivní fronty a zvlášť ukazuje prošlé aktivity, připravené hovory a budoucí dnešní plán; filtr má vlastní řádek ve stejném panelu. Glass zůstává jen jemnou podpůrnou vrstvou shellu dialogů; hlavička i obsah jsou neprůhledné. Kontakty oddělují linky, jejich naléhavost značí krátký text a ikona bez velkých opakovaných pilulek. Focus zůstává viditelný na světlém, tmavém i limetkovém tlačítku. Vypočtený kontrast časových štítků na původním jemném podkladu je 5,06 : 1 (prošlý termín) a 5,50 : 1 (připravenost) ve světlém, 7,76 : 1 a 8,27 : 1 v tmavém motivu; nejde o úplný audit nové kompozice. Vlastní textové helpery mají prefix `dc-`, aby nekolidovaly s Tailwind barvami povrchů. Při omezené průhlednosti má dialog neprůhledný fallback; nepodstatné přechody respektují `prefers-reduced-motion`.

## Stavový model

Kontakt má tři oddělené oblasti:

1. `status` – právě jeden ze šesti procesních stavů.
2. `nextActivity` – volitelný typ a termín dalšího hovoru nebo schůzky.
3. `history` – neměnná chronologie událostí. Počet pokusů se vždy odvozuje pouze z událostí `call_attempt`.

Povolené přechody jsou jediným zdrojem pravdy v `allowedMoves.ts`:

| Z | Kam |
| --- | --- |
| Zásobník | K provolání |
| K provolání | Zásobník, Volat později, Domluvená schůzka, Vyřazeno |
| Volat později | K provolání, Domluvená schůzka, Vyřazeno |
| Domluvená schůzka | Nabraná nemovitost, Vyřazeno |
| Nabraná nemovitost | koncový stav |
| Vyřazeno | koncový stav |

Žádný přesun sám o sobě nevytvoří pokus. Pokus vznikne pouze potvrzením formuláře „Zaznamenat výsledek“.

## Časová pravidla a předpoklady

Výsledek hovoru vyžaduje výslovně zvolený budoucí termín, pokud jednání nekončí. Krátká automatická doporučení podle zdroje byla odstraněna. Rychlé volby „Zítra v 9:00“ a „Pozítří v 9:00“ pouze vyplní upravitelný termín.

Jednorázový přechod naplánovaného hovoru do připraveného stavu zatím zachovává původní toleranci (tipař 20 s, ostatní zdroje 1 h). Tato zděděná tolerance není ověřeným produktovým pravidlem. Fronta ukazuje prošlý termín ihned, nezávisle na tomto přechodu.

Všechny vstupy a výstupy termínů používají `Europe/Prague`. Převod odmítne neexistující lokální čas při změně na letní čas; testy pokrývají 23hodinový i 25hodinový den.

## Uložení dema

Stav kontaktů se ukládá do `localStorage` pod verzovaným klíčem `obvolavani-portfolio-demo-v2`. Úspěšné čtení rozlišuje chybějící klíč, neplatný obsah a platný dataset. Při neplatném JSON, neznámé verzi nebo duplicitních ID se použije bezpečný výchozí dataset a UI zobrazí upozornění na obnovu.

Pokud se úložiště vůbec nepodaří přečíst, demo dál funguje v paměti, ale automatické ukládání zůstane pro tuto relaci vypnuté, aby výchozí dataset nepřepsal neznámý původní stav. Vědomě potvrzený reset smí zápis zkusit a po úspěchu persistenci znovu povolí. Pokud selže zápis po úspěšném čtení, další akce dál fungují v paměti a UI pravdivě upozorní, že změny nemusí zůstat zachované.

Pracovní UI výběr má samostatný verzovaný klíč `obvolavani-portfolio-ui-v1` v `sessionStorage`. Obsahuje pohled a oddělené filtry fronty a Nových kontaktů; starší platný UI záznam se načte s výchozími filtry nového pohledu. Nemění schéma kontaktů a nikdy neobnovuje otevřený dialog . Neplatné enum hodnoty, JSON nebo blokované úložiště vedou k bezpečnému výchozímu pohledu. Nové syntetické položky jsou součástí výchozího datasetu, ale existující platně uložená data se nepřepisují; v takovém prohlížeči budou dostupné až po vědomém obnovení dema.

## Podklady pro screenshoty

Čtyři snímky v [`artifacts/digital-call-visual-qa/`](artifacts/digital-call-visual-qa/README.md) dokumentují **historickou citronovo-grafitovou paletu** a neověřují současný bílý redesign. Nejsou to portfoliové exporty; ty zůstávají nedokončené a jejich scénář je v [`capture-checklist.md`](artifacts/digital-call-portfolio/capture-checklist.md).

## Přístupnost

- Všechny podstatné akce jsou dostupné tlačítky bez drag-and-drop.
- Dialogy zachytávají focus, reagují na Escape a po zavření focus vracejí. Při vnořeném formuláři je detail inertní a Escape zavře pouze horní vrstvu.
- Formuláře mají popisky, chybové zprávy a textové významy stavů.
- Viditelný focus a stavové štítky nevyjadřují informaci jen barvou.
- Rozhraní se skládá od telefonu přes tablet po široký desktop.

## Omezení dema

- Bez backendu, autentizace, skutečného volání, e-mailu a zpráv.
- Stav je lokální pro jeden prohlížeč.
- Neproběhl výzkum s reálnými makléři ani měření obchodního dopadu.
- Zdrojově závislé intervaly čekají na porovnání s původním pohovorovým zadáním.

## Pracovní detail – druhá UX iterace

- Kontext a poslední dohoda vlevo, inline zápis vpravo; na mobilu pod sebou.
- Poznámka je samostatný zápis bez pokusu o hovor. Rozepsané hodnoty se ukládají do `sessionStorage` podle kontaktu (`dc-work-*`), odděleně od přijatých změn.
- „Uložit a další“ postupuje zachyceným pořadím aktuálního výběru. Na konci se vrátí do původního pohledu.
- Schůzka podporuje nabrání, pokračování jednání, přesunutí, neuskutečnění a ukončení. Nevytváří pokusy o hovor.
- Uzavřený kontakt lze znovu otevřít s důvodem. Historie se nemaže.
- Proces na užších displejích používá svislé rozložení místo povinného horizontálního posouvání.

Ověření: unit testy doménových přechodů, pořadí fronty a ochrany proti duplicitnímu zápisu; lint, TypeScript a produkční sestavení. Tato iterace zatím nemá dokončené vizuální ani uživatelské testování s makléři.

Filtry Lokalita, Nemovitost a Zdroj v Nových kontaktech používají společný vícenásobný výběr s hledáním. Změny se aplikují až tlačítkem Uložit; zavření nabídky rozpracované volby zahodí. Vymazat připraví prázdný výběr, který se také musí uložit. Volby uvnitř filtru se spojují jako OR, jednotlivé filtry jako AND. Uložené volby mají samostatné odebíratelné štítky a obnovují se ze sessionStorage včetně starších jednopoložkových nastavení.
