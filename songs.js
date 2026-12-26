import { lang } from './i18n.js';
// Public domain songs. Each token is note/beats/syllable. A trailing "-" joins the
// syllable to the next one, "~" holds the previous syllable, "R" is a rest.
// One line of text = one line of lyrics. chords: chord/beats, over the whole song.
const RAW = [
  { id: 'row', title: 'Row, Row, Row Your Boat', level: 1, origin: 'Traditional, 1852', bpm: 190, group: 6,
    tip: 'Breathe before each line and let every line float on one breath.',
    chords: 'C/6 C/6 C/6 C/6 C/6 C/6 G/6 C/6',
    text: `C4/3/Row, C4/3/row, C4/2/row D4/1/your E4/3/boat
E4/2/Gent- D4/1/ly E4/2/down F4/1/the G4/6/stream
C5/1/Mer- C5/1/ri- C5/1/ly, G4/1/mer- G4/1/ri- G4/1/ly, E4/1/mer- E4/1/ri- E4/1/ly, C4/1/mer- C4/1/ri- C4/1/ly
G4/2/Life F4/1/is E4/2/but D4/1/a C4/6/dream` },
  { id: 'twinkle', title: 'Twinkle, Twinkle, Little Star', level: 1, origin: 'Jane Taylor, 1806', bpm: 92, group: 4,
    tip: 'The jump on the second "twinkle" is a fifth. Think of the high note before you sing it.',
    chords: 'C/4 F/2 C/2 F/2 C/2 G/2 C/2 C/2 F/2 C/2 G/2 C/2 F/2 C/2 G/2 C/4 F/2 C/2 F/2 C/2 G/2 C/2',
    text: `C4/1/Twin- C4/1/kle, G4/1/twin- G4/1/kle, A4/1/lit- A4/1/tle G4/2/star,
F4/1/How F4/1/I E4/1/won- E4/1/der D4/1/what D4/1/you C4/2/are!
G4/1/Up G4/1/a- F4/1/bove F4/1/the E4/1/world E4/1/so D4/2/high,
G4/1/Like G4/1/a F4/1/dia- F4/1/mond E4/1/in E4/1/the D4/2/sky,
C4/1/Twin- C4/1/kle, G4/1/twin- G4/1/kle, A4/1/lit- A4/1/tle G4/2/star,
F4/1/How F4/1/I E4/1/won- E4/1/der D4/1/what D4/1/you C4/2/are!` },
  { id: 'joy', title: 'Ode to Joy (Joyful, Joyful)', level: 1, origin: 'Beethoven, 1824; Henry van Dyke, 1907', bpm: 104, group: 4,
    tip: 'Almost all steps, no leaps. Connect the notes as if drawing one unbroken line.',
    chords: 'C/4 G/4 C/4 G/4 C/4 G/4 C/4 G/2 C/2 G/2 C/2 G/2 C/2 G/2 C/2 G/4 C/4 G/4 C/4 G/2 C/2',
    text: `E4/1/Joy- E4/1/ful, F4/1/joy- G4/1/ful, G4/1/we F4/1/a- E4/1/dore D4/1/Thee,
C4/1/God C4/1/of D4/1/glo- E4/1/ry, E4/1.5/Lord D4/.5/of D4/2/love;
E4/1/Hearts E4/1/un- F4/1/fold G4/1/like G4/1/flow'rs F4/1/be- E4/1/fore D4/1/Thee,
C4/1/Op- C4/1/'ning D4/1/to E4/1/the D4/1.5/sun C4/.5/a- C4/2/bove.
D4/1/Melt D4/1/the E4/1/clouds C4/1/of D4/1/sin E4/.5/and F4/.5/~ E4/1/sad- C4/1/ness;
D4/1/Drive E4/.5/the F4/.5/~ E4/1/dark D4/1/of C4/1/doubt D4/1/a- G3/2/way;
E4/1/Giv- E4/1/er F4/1/of G4/1/im- G4/1/mor- F4/1/tal E4/1/glad- D4/1/ness,
C4/1/Fill C4/1/us D4/1/with E4/1/the D4/1.5/light C4/.5/of C4/2/day!` },
  { id: 'birthday', title: 'Happy Birthday to You', level: 1, origin: 'Patty and Mildred Hill, 1893', bpm: 100, group: 3,
    tip: 'The third line leaps a whole octave. Keep your jaw loose and let the sound get lighter as it rises.',
    chords: 'N/1 C/3 G/3 G/3 C/3 C/3 F/3 C/2 G/1 C/3',
    text: `G3/.75/Hap- G3/.25/py A3/1/birth- G3/1/day C4/1/to B3/2/you,
G3/.75/Hap- G3/.25/py A3/1/birth- G3/1/day D4/1/to C4/2/you,
G3/.75/Hap- G3/.25/py G4/1/birth- E4/1/day, C4/1/dear B3/1/sing- A3/1/er,
F4/.75/Hap- F4/.25/py E4/1/birth- C4/1/day D4/1/to C4/3/you!` },
  { id: 'saints', title: 'When the Saints Go Marching In', level: 2, origin: 'Traditional spiritual', bpm: 132, group: 4,
    tip: 'Long notes at the end of each phrase: keep the air moving until the very end.',
    chords: 'N/3 C/4 C/4 C/4 C/4 C/4 C/4 G/4 G/4 C/4 C/4 F/4 C/4 G/4 C/4',
    text: `C4/1/Oh E4/1/when F4/1/the G4/4/saints
R/1 C4/1/go E4/1/march- F4/1/ing G4/4/in,
R/1 C4/1/oh E4/1/when F4/1/the G4/2/saints E4/2/go C4/2/march- E4/2/ing D4/4/in,
R/1 E4/1/I E4/1/want D4/1/to C4/3/be C4/1/in E4/2/that G4/2/num- F4/2/ber,
E4/1/when F4/1/the G4/2/saints E4/2/go C4/2/march- D4/2/ing C4/4/in.` },
  { id: 'jingle', title: 'Jingle Bells (chorus)', level: 2, origin: 'James Pierpont, 1857', bpm: 168, group: 4,
    tip: 'Crisp consonants, quick tongue, but never let the vowels go short on the long notes.',
    chords: 'C/4 C/4 C/4 C/4 F/4 C/4 D/4 G/4 C/4 C/4 C/4 C/4 F/4 C/4 G/4 C/4',
    text: `E4/1/Jin- E4/1/gle E4/2/bells, E4/1/jin- E4/1/gle E4/2/bells, E4/1/jin- G4/1/gle C4/1.5/all D4/.5/the E4/4/way!
F4/1/Oh F4/1/what F4/1.5/fun F4/.5/it F4/1/is E4/1/to E4/1/ride E4/.5/in E4/.5/a E4/1/one- D4/1/horse D4/1/o- E4/1/pen D4/2/sleigh, G4/2/hey!
E4/1/Jin- E4/1/gle E4/2/bells, E4/1/jin- E4/1/gle E4/2/bells, E4/1/jin- G4/1/gle C4/1.5/all D4/.5/the E4/4/way!
F4/1/Oh F4/1/what F4/1.5/fun F4/.5/it F4/1/is E4/1/to E4/1/ride E4/.5/in E4/.5/a G4/1/one- G4/1/horse F4/1/o- D4/1/pen C4/4/sleigh!` },
  { id: 'grace', title: 'Amazing Grace', level: 2, origin: 'John Newton, 1779', bpm: 84, group: 3,
    tip: 'Sing it slowly on supported breath. The small turns on one syllable should stay smooth, with no "h" between notes.',
    chords: 'N/1 C/3 C/3 F/3 C/3 C/3 Am/3 G/3 G/3 C/3 C/3 F/3 C/3 Am/3 G/3 C/3 C/2',
    text: `G3/1/A- C4/2/maz- E4/.5/ing C4/.5/~ E4/2/grace, D4/1/how C4/2/sweet A3/1/the G3/2/sound
G3/1/that C4/2/saved E4/.5/a C4/.5/~ E4/2/wretch D4/1/like G4/5/me!
E4/1/I G4/2/once E4/.5/was C4/.5/~ E4/2/lost, D4/1/but C4/2/now A3/1/am G3/2/found,
G3/1/was C4/2/blind, E4/.5/but C4/.5/~ E4/2/now D4/1/I C4/5/see.` },
  { id: 'auld', title: 'Auld Lang Syne', level: 2, origin: 'Robert Burns, 1788', bpm: 92, group: 4,
    tip: 'The chorus starts at the top of the range. Take a low, silent breath just before it.',
    chords: 'N/1 F/4 C/4 F/4 Bb/4 F/4 C/4 Bb/2 C/2 F/4 F/4 C/4 F/4 Bb/4 F/4 C/4 Bb/2 C/2 F/3',
    text: `C4/1/Should F4/1.5/auld F4/.5/ac- F4/1/quaint- A4/1/ance G4/1.5/be F4/.5/for- G4/1/got,
A4/1/and F4/1.5/nev- F4/.5/er A4/1/brought C5/1/to D5/3/mind?
D5/1/Should C5/1.5/auld A4/.5/ac- A4/1/quaint- F4/1/ance G4/1.5/be F4/.5/for- G4/1/got,
A4/1/and F4/1.5/days D4/.5/of D4/1/auld C4/1/lang F4/3/syne?
D5/1/For C5/1.5/auld A4/.5/~ A4/1/lang F4/1/~ G4/1.5/syne, F4/.5/my G4/1/dear,
D5/1/for C5/1.5/auld A4/.5/~ A4/1/lang C5/1/~ D5/3/syne,
D5/1/we'll C5/1.5/tak' A4/.5/a A4/1/cup F4/1/o' G4/1.5/kind- F4/.5/ness G4/1/yet,
A4/1/for F4/1.5/auld D4/.5/~ D4/1/lang C4/1/~ F4/3/syne.` },
  { id: 'silent', title: 'Silent Night', level: 3, origin: 'Franz Gruber, 1818; John Young, 1859', bpm: 112, group: 6,
    tip: 'The top note on "heavenly" wants less volume, not more. Head voice, tall vowel.',
    chords: 'C/6 C/6 G/6 C/6 F/6 C/6 F/6 C/6 G/6 C/6 C/3 G/3 C/6',
    text: `G4/1.5/Si- A4/.5/~ G4/1/lent E4/3/night, G4/1.5/ho- A4/.5/~ G4/1/ly E4/3/night,
D5/2/all D5/1/is B4/3/calm, C5/2/all C5/1/is G4/3/bright
A4/2/Round A4/1/yon C5/1.5/vir- B4/.5/~ A4/1/gin G4/1.5/moth- A4/.5/er G4/1/and E4/3/child,
A4/2/ho- A4/1/ly C5/1.5/in- B4/.5/fant A4/1/so G4/1.5/ten- A4/.5/der G4/1/and E4/3/mild,
D5/2/sleep D5/1/in F5/1.5/heav- D5/.5/en- B4/1/ly C5/3/peace, E5/3/~
C5/1.5/sleep G4/.5/~ E4/1/in G4/1.5/heav- F4/.5/en- D4/1/ly C4/6/peace.` },
  { id: 'greensleeves', title: 'Greensleeves', level: 3, origin: 'Traditional English, 16th century', bpm: 150, group: 6,
    tip: 'The raised notes just under the key note are easy to sing flat. Aim for the top edge of them.',
    chords: 'N/1 Am/6 G/6 Am/6 E/6 Am/6 G/6 Am/3 E/3 Am/6 C/6 G/6 Am/6 E/6 C/6 G/6 Am/3 E/3 Am/6',
    text: `A4/1/A- C5/2/las, D5/1/my E5/1.5/love, F5/.5/~ E5/1/you D5/2/do B4/1/me G4/1.5/wrong A4/.5/~
B4/1/to C5/2/cast A4/1/me A4/1.5/off G#4/.5/~ A4/1/dis- B4/2/cour- G#4/1/teous- E4/2/ly,
A4/1/for C5/2/I D5/1/have E5/1.5/loved F5/.5/~ E5/1/you D5/2/well B4/1/and G4/1.5/long, A4/.5/~
B4/1/de- C5/1.5/light- B4/.5/~ A4/1/ing G#4/1.5/in F#4/.5/~ G#4/1/your A4/2/com- A4/1/pa- A4/3/ny.
G5/3/Green- G5/1.5/sleeves F5/.5/~ E5/1/was D5/2/all B4/1/my G4/1.5/joy, A4/.5/~ B4/1/~
C5/2/Green- A4/1/~ A4/1.5/sleeves G#4/.5/~ A4/1/was B4/2/my G#4/1/de- E4/3/light,
G5/3/Green- G5/1.5/sleeves F5/.5/was E5/1/my D5/2/heart B4/1/of G4/1.5/gold, A4/.5/~
B4/1/and C5/1.5/who B4/.5/but A4/1/my G#4/1.5/la- F#4/.5/dy G#4/1/Green- A4/6/sleeves.` },
  { id: 'banner', title: 'The Star-Spangled Banner', level: 3, origin: 'Francis Scott Key, 1814; John Stafford Smith', bpm: 88, group: 3,
    tip: 'Famous for its range of an octave and a half. Start lower and softer than you think, and save the breath for "free".',
    chords: 'N/1 C/3 C/3 C/1 D/2 G/3 C/3 G/3 C/3 C/3 C/3 C/3 C/1 D/2 G/3 C/3 G/3 C/3 C/3 C/3 C/3 G/3 G/3 C/3 G/3 C/1 D/2 G/3 C/3 F/3 Dm/3 G/3 C/3 C/3 C/2 G/1 C/2',
    text: `G4/.75/O E4/.25/~ C4/1/say, E4/1/can G4/1/you C5/2/see, E5/.75/by D5/.25/the C5/1/dawn's E4/1/ear- F#4/1/ly G4/2/light,
G4/.5/what G4/.5/so E5/1.5/proud- D5/.5/ly C5/1/we B4/2/hailed A4/.5/at B4/.5/the C5/1/twi- C5/1/light's G4/1/last E4/1/gleam- C4/1/ing,
G4/.75/whose E4/.25/~ C4/1/broad E4/1/stripes G4/.5/and G4/.5/bright C5/2/stars, E5/.75/through D5/.25/the C5/1/per- E4/1/il- F#4/1/ous G4/2/fight,
G4/.5/o'er G4/.5/the E5/1.5/ram- D5/.5/parts C5/1/we B4/2/watched A4/.5/were B4/.5/so C5/1/gal- C5/1/lant- G4/1/ly E4/1/stream- C4/1/ing?
E5/.5/And E5/.5/the E5/1/rock- F5/1/et's G5/1/red G5/2/glare, F5/.5/the E5/.5/bombs D5/1/burst- E5/1/ing F5/1/in F5/2/air,
F5/1/gave E5/1.5/proof D5/.5/through C5/1/the B4/2/night A4/.5/that B4/.5/our C5/1/flag E4/1/was F#4/1/still G4/2/there.
G4/1/O C5/1/say, C5/1/does C5/.5/that B4/.5/~ A4/1/star- A4/1/span- A4/1/gled D5/1/ban- F5/.5/ner E5/.5/~ D5/.5/yet C5/.5/~ C5/1/wave B4/1/~
G4/.5/o'er G4/.5/the C5/1.5/land D5/.5/of E5/.5/the F5/.5/~ G5/2/free C5/.5/and D5/.5/the E5/1.5/home F5/.5/of D5/1/the C5/2/brave?` },
  { id: 'ducklings', title: 'Alle meine Entchen', level: 1, origin: 'German nursery song, 19th century', bpm: 104, group: 4,
    tip: 'Up the scale and back down, only five steps and one more. Good for finding every note exactly.',
    de: { origin: 'Volkslied, 19. Jahrhundert', tip: 'Die Tonleiter hinauf und wieder zurück. Gut, um jeden Ton genau zu treffen.' },
    chords: 'C/4 C/4 F/4 C/4 F/4 C/4 G/4 C/4 G/4 C/4',
    text: `C4/1/Al- D4/1/le E4/1/mei- F4/1/ne G4/2/Ent- G4/2/chen
A4/1/schwim- A4/1/men A4/1/auf A4/1/dem G4/4/See,
A4/1/schwim- A4/1/men A4/1/auf A4/1/dem G4/4/See,
F4/1/Köpf- F4/1/chen F4/1/in F4/1/das E4/2/Was- E4/2/ser,
D4/1/Schwänz- D4/1/chen D4/1/in D4/1/die C4/4/Höh.` },
  { id: 'hans', title: 'Hänschen klein', level: 1, origin: 'German folk tune; Franz Wiedemann, 19th century', bpm: 112, group: 4,
    tip: 'Small skips of a third. Hear the lower note before you drop to it.',
    de: { origin: 'Volksweise; Franz Wiedemann, 19. Jahrhundert', tip: 'Kleine Sprünge abwärts. Hör den tieferen Ton, bevor du hinuntergehst.' },
    chords: 'C/4 G/4 C/4 C/4 C/4 G/4 C/4 C/4 G/4 G/4 C/4 C/4 C/4 G/4 C/4 C/4',
    text: `G4/1/Häns- E4/1/chen E4/2/klein F4/1/ging D4/1/al- D4/2/lein
C4/1/in D4/1/die E4/1/wei- F4/1/te G4/1/Welt G4/1/hin- G4/2/ein.
G4/1/Stock E4/1/und E4/2/Hut F4/1/steht D4/1/ihm D4/2/gut,
C4/1/ist E4/1/gar G4/1/wohl- G4/1/ge- C4/4/mut.
D4/1/A- D4/1/ber D4/1/Mut- D4/1/ter D4/1/wei- E4/1/net F4/2/sehr,
E4/1/hat E4/1/ja E4/1/nun E4/1/kein E4/1/Häns- F4/1/chen G4/2/mehr.
G4/1/„Wünsch E4/1/dir E4/2/Glück!“ F4/1/sagt D4/1/ihr D4/2/Blick,
C4/1/„kehr E4/1/nur G4/1/bald G4/1/zu- C4/4/rück!“` },
  { id: 'tannenbaum', title: 'O Tannenbaum', level: 2, origin: 'Traditional melody; Ernst Anschütz, 1824', bpm: 92, group: 3,
    tip: 'The middle part jumps straight into the high notes. Breathe low first and keep them light.',
    de: { origin: 'Volksweise; Ernst Anschütz, 1824', tip: 'Der Mittelteil springt gleich in die Höhe. Atme vorher tief und sing die hohen Töne leicht.' },
    chords: 'N/.5 F/3 F/3 C/3 C/1 F/2 F/1 Bb/2 Gm/3 C/3 F/3 F/3 F/3 C/3 C/1 F/1',
    text: `C4/.5/O F4/.75/Tan- F4/.25/nen- F4/1.5/baum, G4/.5/o A4/.75/Tan- A4/.25/nen- A4/1.5/baum, A4/.5/wie G4/.5/treu A4/.5/sind Bb4/1/dei- E4/1/ne G4/1/Blät- F4/1/ter!
R/.5 C5/.5/Du C5/.5/grünst A4/.5/nicht D5/1.5/nur C5/.5/zur C5/.5/Som- Bb4/.5/mers- Bb4/1.5/zeit, Bb4/.5/nein, Bb4/.5/auch G4/.5/im C5/1.5/Win- Bb4/.5/ter, Bb4/.5/wenn A4/.5/es A4/1/schneit.
R/.5 C4/.5/O F4/.75/Tan- F4/.25/nen- F4/1.5/baum, G4/.5/o A4/.75/Tan- A4/.25/nen- A4/1.5/baum, A4/.5/wie G4/.5/treu A4/.5/sind Bb4/1/dei- E4/1/ne G4/1/Blät- F4/1/ter!` },
];

// German titles, notes and, where the song has them, German lyrics.
const GERMAN = {
  "row": {
    "origin": "Traditionell, 1852",
    "tip": "Atme vor jeder Zeile und lass jede Zeile auf einem Atem schweben."
  },
  "twinkle": {
    "origin": "Jane Taylor, 1806",
    "tip": "Der Sprung beim zweiten „twinkle“ ist eine Quinte. Denk den hohen Ton, bevor du ihn singst."
  },
  "joy": {
    "title": "Freude, schöner Götterfunken",
    "origin": "Beethoven, 1824; Friedrich Schiller, 1785",
    "tip": "Fast nur Schritte, keine Sprünge. Verbinde die Töne, als würdest du eine einzige Linie zeichnen.",
    "text": "E4/1/Freu- E4/1/de, F4/1/schö- G4/1/ner G4/1/Göt- F4/1/ter- E4/1/fun- D4/1/ken,\nC4/1/Toch- C4/1/ter D4/1/aus E4/1/E- E4/1.5/ly- D4/.5/si- D4/2/um,\nE4/1/wir E4/1/be- F4/1/tre- G4/1/ten G4/1/feu- F4/1/er- E4/1/trun- D4/1/ken,\nC4/1/Himm- C4/1/li- D4/1/sche, E4/1/dein D4/1.5/Hei- C4/.5/lig- C4/2/tum.\nD4/1/Dei- D4/1/ne E4/1/Zau- C4/1/ber D4/1/bin- E4/.5/den F4/.5/~ E4/1/wie- C4/1/der,\nD4/1/was E4/.5/die F4/.5/~ E4/1/Mo- D4/1/de C4/1/streng D4/1/ge- G3/2/teilt;\nE4/1/al- E4/1/le F4/1/Men- G4/1/schen G4/1/wer- F4/1/den E4/1/Brü- D4/1/der,\nC4/1/wo C4/1/dein D4/1/sanf- E4/1/ter D4/1.5/Flü- C4/.5/gel C4/2/weilt."
  },
  "birthday": {
    "origin": "Patty und Mildred Hill, 1893",
    "tip": "Die dritte Zeile springt eine ganze Oktave. Lass den Kiefer locker und den Klang nach oben leichter werden."
  },
  "saints": {
    "origin": "Traditionelles Spiritual",
    "tip": "Lange Töne am Ende jeder Phrase: Lass die Luft bis ganz zum Schluss fließen."
  },
  "jingle": {
    "title": "Jingle Bells (Refrain)",
    "origin": "James Pierpont, 1857",
    "tip": "Knackige Konsonanten, schnelle Zunge, aber kürze nie die Vokale auf den langen Tönen."
  },
  "grace": {
    "origin": "John Newton, 1779",
    "tip": "Sing es langsam auf gestütztem Atem. Die kleinen Wendungen auf einer Silbe bleiben weich, ohne „h“ zwischen den Tönen."
  },
  "auld": {
    "origin": "Robert Burns, 1788",
    "tip": "Der Refrain beginnt ganz oben im Umfang. Atme kurz davor tief und lautlos ein."
  },
  "silent": {
    "title": "Stille Nacht",
    "origin": "Franz Gruber und Joseph Mohr, 1818",
    "tip": "Der höchste Ton auf „himmlischer“ braucht weniger Lautstärke, nicht mehr. Kopfstimme, großer Vokal.",
    "text": "G4/1.5/Stil- A4/.5/~ G4/1/le E4/3/Nacht, G4/1.5/hei- A4/.5/li- G4/1/ge E4/3/Nacht!\nD5/2/Al- D5/1/les B4/3/schläft, C5/2/ein- C5/1/sam G4/3/wacht\nA4/2/nur A4/1/das C5/1.5/trau- B4/.5/~ A4/1/te, G4/1.5/hoch- A4/.5/hei- G4/.5/li- G4/.5/ge E4/3/Paar.\nA4/2/Hol- A4/1/der C5/1.5/Kna- B4/.5/be A4/1/im G4/1.5/lo- A4/.5/cki- G4/1/gen E4/3/Haar,\nD5/2/schlaf D5/1/in F5/1.5/himm- D5/.5/li- B4/1/scher C5/3/Ruh, E5/3/~\nC5/1.5/schlaf G4/.5/~ E4/1/in G4/1.5/himm- F4/.5/li- D4/1/scher C4/6/Ruh."
  },
  "greensleeves": {
    "origin": "Traditionell englisch, 16. Jahrhundert",
    "tip": "Die erhöhten Töne knapp unter dem Grundton werden leicht zu tief. Ziel auf ihre obere Kante."
  },
  "banner": {
    "origin": "Francis Scott Key, 1814; John Stafford Smith",
    "tip": "Berühmt für den Umfang von anderthalb Oktaven. Beginne tiefer und leiser, als du denkst, und spar den Atem für „free“."
  }
};

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parseNote(s) {
  const [, l, acc, oct] = /^([A-G])([#b]?)(\d)$/.exec(s);
  return STEP[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12 * (+oct + 1);
}
function parseChord(s) {
  if (s === 'N') return null;
  const [, l, acc, minor] = /^([A-G])([#b]?)(m?)$/.exec(s);
  return { root: (STEP[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12, minor: !!minor };
}
function parse(raw) {
  let b = 0;
  const notes = [], lines = [];
  raw.text.split('\n').forEach((line, li) => {
    lines.push([]);
    for (const tok of line.trim().split(/\s+/)) {
      const [n, d, syl] = tok.split('/');
      if (n !== 'R') { notes.push({ b, d: +d, midi: parseNote(n), syl, line: li }); if (syl !== '~') lines[li].push(notes.length - 1); }
      b += +d;
    }
  });
  let c = 0;
  const chords = raw.chords.split(' ').map(tok => { const [n, d] = tok.split('/'); const o = { b: c, d: +d, chord: parseChord(n) }; c += +d; return o; });
  const m = notes.map(n => n.midi);
  return { ...raw, notes, lines, chords, beats: b, chordBeats: c, lo: Math.min(...m), hi: Math.max(...m) };
}
export const SONGS = RAW.map(parse);
export const SONGS_DE = RAW.map(r => parse({ ...r, ...r.de, ...GERMAN[r.id] }));
export const songs = () => (lang() === 'de' ? SONGS_DE : SONGS);
export const songById = id => songs().find(s => s.id === id);
