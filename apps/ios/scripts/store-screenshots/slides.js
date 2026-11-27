const glow = (left, top, size, color) => ({ left: left + 'px', top: top + 'px', width: size + 'px', height: size + 'px', background: color });

const SLIDES = [
  {
    shot: '1-today', top: 970,
    bg: 'linear-gradient(165deg, #0a5fd6 0%, #1f7bff 45%, #5aa2ff 100%)',
    glow1: glow(-260, -220, 900, 'rgb(255 255 255 / 0.16)'), glow2: glow(760, 900, 900, 'rgb(140 200 255 / 0.35)'),
    copy: {
      en: ["Your family's day, in one place", 'School runs, practice and plans. Everyone sees what comes next.'],
      cs: ['Den celé rodiny na jednom místě', 'Cesta do školy, tréninky i plány. Všichni vidí, co je na řadě.'],
      pl: ['Dzień całej rodziny w jednym miejscu', 'Szkoła, treningi i plany. Wszyscy widzą, co dalej.'],
    },
  },
  {
    shot: '2-family',
    bg: 'linear-gradient(165deg, #e0452a 0%, #f2643c 50%, #ff9a63 100%)',
    glow1: glow(700, -300, 900, 'rgb(255 255 255 / 0.18)'), glow2: glow(-300, 1100, 800, 'rgb(255 200 150 / 0.35)'),
    copy: {
      en: ['One shared plan for the whole family', 'Invite your partner and the kids, and plan together.'],
      cs: ['Jeden společný plán pro celou rodinu', 'Pozvěte partnera i děti a plánujte spolu.'],
      pl: ['Jeden wspólny plan dla całej rodziny', 'Zaproś partnera i dzieci, i planujcie razem.'],
    },
  },
  {
    shot: '3-free',
    bg: 'linear-gradient(165deg, #4a35e0 0%, #6a55f5 50%, #9a86ff 100%)',
    glow1: glow(-250, -250, 900, 'rgb(255 255 255 / 0.16)'), glow2: glow(800, 1000, 800, 'rgb(190 170 255 / 0.4)'),
    copy: {
      en: ['Find a time that suits everyone', "See at a glance when everyone's free."],
      cs: ['Najděte čas, který sedí všem', 'Na první pohled vidíte, kdy mají všichni volno.'],
      pl: ['Znajdź czas, który pasuje wszystkim', 'Od razu widać, kiedy wszyscy mają czas.'],
    },
  },
  {
    shot: '4-coming',
    bg: 'linear-gradient(165deg, #d62f67 0%, #ec4f84 50%, #ff8fb0 100%)',
    glow1: glow(650, -280, 900, 'rgb(255 255 255 / 0.18)'), glow2: glow(-300, 1050, 800, 'rgb(255 180 210 / 0.4)'),
    copy: {
      en: ["Know who's coming", 'Everyone answers: going, maybe or not going.'],
      cs: ['Víte, kdo přijde', 'Každý odpoví: přijdu, možná, nebo nepřijdu.'],
      pl: ['Wiesz, kto przyjdzie', 'Każdy odpowiada: będę, może albo nie będę.'],
    },
  },
  {
    shot: '5-clash',
    bg: 'linear-gradient(165deg, #087f74 0%, #0fa292 50%, #3fcbb6 100%)',
    glow1: glow(-250, -250, 900, 'rgb(255 255 255 / 0.15)'), glow2: glow(780, 950, 850, 'rgb(150 240 220 / 0.35)'),
    copy: {
      en: ['Spot clashes before they happen', 'Practice overlaps with work? You see it straight away.'],
      cs: ['Kolize uvidíte dopředu', 'Trénink se kryje s prací? Uvidíte to hned.'],
      pl: ['Kolizje widać z wyprzedzeniem', 'Trening nakłada się na pracę? Zobaczysz to od razu.'],
    },
  },
  {
    shot: '6-goals',
    bg: 'linear-gradient(165deg, #d9560b 0%, #ef7417 50%, #ffa64d 100%)',
    glow1: glow(700, -280, 900, 'rgb(255 255 255 / 0.18)'), glow2: glow(-280, 1050, 800, 'rgb(255 210 150 / 0.4)'),
    copy: {
      en: ['Goals you reach together', 'Read together, walk more and cheer each other on.'],
      cs: ['Cíle, které plníte společně', 'Společné čtení, víc kroků a vzájemné povzbuzení.'],
      pl: ['Cele, które osiągacie razem', 'Wspólne czytanie, więcej kroków i wzajemny doping.'],
    },
  },
  {
    shot: '7-club',
    bg: 'linear-gradient(165deg, #0f7a43 0%, #18995a 50%, #45c07f 100%)',
    glow1: glow(-250, -250, 900, 'rgb(255 255 255 / 0.15)'), glow2: glow(780, 1000, 850, 'rgb(160 240 190 / 0.35)'),
    copy: {
      en: ['For teams and clubs too', "Practice, meetings and who's coming, all in one place."],
      cs: ['Pro týmy a kluby taky', 'Tréninky, porady a kdo přijde, vše na jednom místě.'],
      pl: ['Także dla zespołów i klubów', 'Treningi, spotkania i kto przyjdzie, wszystko w jednym miejscu.'],
    },
  },
];
