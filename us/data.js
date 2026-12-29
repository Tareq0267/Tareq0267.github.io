/* =====================================================================
   ADAM & ALVY: everything on the page comes from here.
   Add a memory, a photo or a letter by editing this file only; the
   layout never needs to change. (A .js file rather than .json so the
   page still works when opened straight from disk.)
   ===================================================================== */
window.US = {
  names: ['Adam', 'Alvy'],

  // The day she said yes. Drives the counter, the monthiversaries and the anniversaries.
  since: '2026-09-27T00:00:00+08:00',

  // Optional soft gate: a question only she would know. This keeps casual visitors
  // out but it is NOT real security (the page and photos are public on GitHub).
  // To turn it on, open the page, run  usHash('the answer')  in the browser console
  // and paste the number below. Answers are compared lowercase, spaces trimmed.
  gate: null,
  // gate: { question: 'what title did we fight about?', hash: 0 },

  prologue: 'Somewhere along the way you became my favourite part of every day.',

  // The film Alvy made for our first date. The heart of this site: it gets its
  // own section, right after the prologue. `tribute` is Adam's words under it.
  film: {
    src: 'video/our-first-date.mp4', poster: 'video/our-first-date.jpg',
    title: 'Our First Date', by: 'Alvy', date: '26 September 2026', edition: 'Brown Formal Edition', length: '1:18',
    quote: 'I’m looking forward to the day when I don’t have to introduce you as someone I’m getting to know, but as my partner.',
    after: 'and the very next day, I asked you to be exactly that ♡',
    // TODO Adam: a draft in your voice. Rewrite it in your own words.
    tribute: [
      'You made this for our first date. A whole film, from you, about us.',
      'Nobody has ever made anything like this for me. Every slide, every word, every little flower: you put your whole heart into it.',
      'It is genuinely the sweetest thing anyone has ever made for me, and it made me love you so, so, so much.',
    ],
    sign: 'thank you, sayang. forever grateful,',
  },

  // Our story, oldest first. `when` is free text so a fuzzy date is fine.
  // `photo` (optional) shows as a small polaroid beside the moment.
  story: [
    { when: 'The beginning', title: 'Your very first thread post', place: 'Threads',
      text: 'I stumbled onto it, and ever since then all I have wanted is to be yours.' },
    { when: '21 September 2026', title: 'The first I love you', place: 'You said it first',
      text: 'You said it first. I have been saying it back ever since.' },
    { when: '26 September 2026', title: 'Our first date', place: 'Four Seasons, Tanjung Malim',
      photo: 'photos/2026-09-26-first-date/31.jpg',
      links: [{ href: '#film', text: 'Her film' }, { href: '#dates', text: 'The memo' }],
      text: 'Your first date ever, and the first of thousands. Malatang at Four Seasons, a Grab to Watsons, flowers from me, and then Mama and Baba sent you home: the first time you met them.' },
    { when: '27 September 2026', title: 'The letter', place: 'be_mine.html', tag: 'You said yes', link: '../be_mine.html', linkText: 'Open it',
      text: 'An envelope, a capybara, and one very important question. You said yes.' },
    { when: '29 September 2026', title: 'The surprise dinner', place: 'Safa Restaurant', link: '#dates', linkText: 'The memo',
      photo: 'photos/2026-09-29-second-date/14.jpg',
      text: 'A surprise dinner with Mama and Baba to celebrate my gaji naik. So proud I akhirnya got to belanja you makan heehheehe. They gave you two kuali to masak with, and we held hands for the first time.' },
    { when: '2 October 2026', title: 'My kawan baik di Tanjung Malim', place: 'According to Mama',
      text: 'Mama called you my "kawan baik di Tanjung Malim" heehee. A very, very good friend indeed.' },
    { when: '3 October 2026', title: 'Nenek called you cute', place: 'Nenek approved ♡',
      photo: 'photos/2026-10/01.jpg',
      text: 'Nenek saw your photo from class and said you are comel. She is right, of course. Now it is official.' },
    { when: '4 October 2026', title: 'Our third date', place: 'KL Sentral to Surian, by MRT', link: '#dates', linkText: 'The memo',
      text: 'All in black, formal. Brunch, photos, a movie and bowling.' },
    { when: '13–15 November 2026', title: 'Three days in KL', place: 'Kuala Lumpur', link: '#dates', linkText: 'The memos',
      photo: 'photos/2026-11-14-day-2-blue/17.jpg',
      text: 'Chocolate brown, elegant blue, all black: three days, three themes. Roses and mala hotpot, ice skating, a shark at IKEA, and records at Volume.' },
  ],

  // Date memos, oldest first. Every field is optional. `theme.color` is the swatch.
  // agenda: a list of stops; a stop can have `items` under it.
  // checklist ticks are remembered on the device; `done: true` ticks one by default.
  // photos: a few polaroids pinned to the bottom of the memo.
  dates: [
    {
      title: 'First date', date: '2026-09-26', emoji: '🤎',
      theme: { name: 'Brown, formal', color: '#6b4632' },
      place: 'Four Seasons, Tanjung Malim',
      agendaLabel: 'Aktiviti',
      agenda: [
        { text: 'Makan malatang' },
        { text: 'Gift exchange 🎁' },
        { text: 'Gift unboxing 🎀' },
      ],
      checklist: [
        { text: 'Tripod', done: true },
        { text: 'Powerbank', done: true },
        { text: 'Gift masing-masing', done: true },
        { text: 'DIY bag', done: true },
      ],
      note: 'and then: a Grab to Watsons, flowers for you, and Mama and Baba sending you home. the first time you met them ♡',
      photos: ['photos/2026-09-26-first-date/26.jpg', 'photos/2026-09-26-first-date/33.jpg', 'photos/2026-09-26-first-date/22.jpg'],
    },
    {
      title: 'Second date', date: '2026-09-29', emoji: '🤍',
      theme: { name: 'Surprise', color: '#f4ece6' },
      place: 'Safa Restaurant',
      type: 'Surprise dinner for my gaji naik',
      note: 'I came with Mama and Baba. So proud I akhirnya got to belanja you makan heehheehe. They gave you two kuali to masak with, and we held hands for the first time ♡',
      photos: ['photos/2026-09-29-second-date/10.jpg', 'photos/2026-09-29-second-date/14.jpg', 'photos/2026-09-29-second-date/21.jpg'],
    },
    {
      title: 'Third date', date: '2026-10-04', emoji: '🖤',
      theme: { name: 'Black, formal', color: '#121012' },
      type: 'MRT date',
      agendaLabel: 'Agenda',
      agenda: [
        { text: 'Jumpa di KL Sentral 🚉' },
        { text: 'NU Sentral 🥐', items: ['Pusing-pusing', 'Brunch together'] },
        { text: 'MRT to Surian 🚇' },
        { text: 'Photo date 📸', items: ['Photobooth', 'BookXcess', 'Rooftop photos together'] },
        { text: 'Movie 🎬', items: ['Tengok movie together'] },
        { text: 'Bowling 🎳', items: ['Juara Bowling Alley @ Strand Mall'] },
      ],
      checklist: [
        { text: 'Powerbank' },
        { text: 'Tripod' },
        { text: 'Touch ’n Go topup' },
        { text: 'Black formal outfit 🖤' },
      ],
      photos: ['photos/2026-10-04-third-date/04.jpg', 'photos/2026-10-04-third-date/11.jpg', 'photos/2026-10-04-third-date/14.jpg'],
    },
    {
      title: 'Dinner', date: '2026-10-10', emoji: '🤎',
      theme: { name: 'Tan and brown', color: '#a98767' },
      photos: ['photos/2026-10-10-dinner/01.jpg', 'photos/2026-10-10-dinner/02.jpg', 'photos/2026-10-10-dinner/03.jpg'],
    },
    {
      title: 'Purple day', date: '2026-10-17', emoji: '💜',
      theme: { name: 'Purple and white', color: '#a883ad' },
      photos: ['photos/2026-10-17-purple/02.jpg', 'photos/2026-10-17-purple/04.jpg', 'photos/2026-10-17-purple/05.jpg'],
    },
    {
      title: 'Clayface night', date: '2026-10-31', emoji: '🤎',
      theme: { name: 'Brown', color: '#7a5236' },
      place: 'GSC IOI Mall Damansara',
      agendaLabel: 'Aktiviti',
      agenda: [
        { text: 'Bookshop 📚' },
        { text: 'Makan with Mama and Baba' },
        { text: 'Clayface, 11.50 PM 🎬' },
      ],
      photos: ['photos/2026-10-31-clayface/02.jpg', 'photos/2026-10-31-clayface/09.jpg', 'photos/2026-10-31-clayface/12.jpg'],
    },
    {
      title: 'Blue on blue', date: '2026-11-01', emoji: '💙',
      theme: { name: 'Blue', color: '#7f9fca' },
      photos: ['photos/2026-11-01-blue-scarf/01.jpg', 'photos/2026-11-01-blue-scarf/03.jpg', 'photos/2026-11-01-blue-scarf/05.jpg'],
    },
    {
      title: 'All black', date: '2026-11-07', emoji: '🖤',
      theme: { name: 'Black denim', color: '#1d1b1e' },
      photos: ['photos/2026-11-07-black-denim/05.jpg', 'photos/2026-11-07-black-denim/09.jpg', 'photos/2026-11-07-black-denim/10.jpg'],
    },
    {
      title: 'KL, day 1', date: '2026-11-13', emoji: '🤎',
      theme: { name: 'Chocolate brown', color: '#4e2f22' },
      place: 'KL Sentral & IOI Mall',
      agendaLabel: 'Aktiviti',
      agenda: [
        { text: 'KTM Tanjung Malim to KL Sentral 🚆' },
        { text: 'Pusing-pusing KL Sentral', items: ['Beli wire USB-C'] },
        { text: 'Mala hotpot @ IOI Mall 🌶️' },
      ],
      photos: ['photos/2026-11-13-day-1-brown/04.jpg', 'photos/2026-11-13-day-1-brown/03.jpg', 'photos/2026-11-13-day-1-brown/07.jpg'],
    },
    {
      title: 'KL, day 2', date: '2026-11-14', emoji: '💙',
      theme: { name: 'Elegant blue', color: '#8fb3d1' },
      place: 'Mutiara Damansara & Menara Mustapha Kamal',
      agendaLabel: 'Aktiviti',
      agenda: [
        { text: 'IKEA & IPC Mall 🦈' },
        { text: 'Menara Mustapha Kamal', items: ['Cafe Hetam ☕'] },
        { text: 'Ice skating @ The Curve ⛸️' },
        { text: 'Dinner with Mama and Baba' },
      ],
      photos: ['photos/2026-11-14-day-2-blue/12.jpg', 'photos/2026-11-14-day-2-blue/17.jpg', 'photos/2026-11-14-day-2-blue/21.jpg'],
    },
    {
      title: 'KL, day 3', date: '2026-11-15', emoji: '🖤',
      theme: { name: 'All black', color: '#121012' },
      place: 'TRX, Kuala Lumpur',
      agendaLabel: 'Aktiviti',
      agenda: [
        { text: 'Jalan-jalan around TRX' },
        { text: 'Volume KL 🎶' },
      ],
      note: 'our last day together, this time ♡',
      photos: ['photos/2026-11-15-day-3-black/07.jpg', 'photos/2026-11-15-day-3-black/09.jpg', 'photos/2026-11-15-day-3-black/10.jpg'],
    },
    {
      title: 'Your AGM', date: '2026-11-21', emoji: '💙',
      theme: { name: 'Matching blue', color: '#8fb3d1' },
      place: 'Dewan Seri Tanjung',
      note: 'watching you on that stage. so, so proud of you ♡',
      photos: ['photos/2026-11-21-agm/07.jpg', 'photos/2026-11-21-agm/03.jpg', 'photos/2026-11-21-agm/10.jpg'],
    },
    {
      title: 'Tanjung Malim', date: '2026-11-22', emoji: '🦈',
      theme: { name: 'Race day red', color: '#b3202c' },
      place: 'Tanjung Malim',
      note: 'the day after your AGM ♡',
      photos: ['photos/2026-11-22-tanjung-malim/02.jpg', 'photos/2026-11-22-tanjung-malim/03.jpg', 'photos/2026-11-22-tanjung-malim/04.jpg'],
    },
    {
      title: 'KLCC', date: '2026-12-25', emoji: '🤍',
      theme: { name: 'Cream', color: '#e9dfd0' },
      place: 'KLCC, Kuala Lumpur',
      agendaLabel: 'Aktiviti',
      agenda: [
        { text: 'Nasi lemak 🍛' },
        { text: 'KLCC' },
        { text: 'Khan, 12 AM 🎬' },
      ],
      photos: ['photos/2026-12-25-christmas-klcc/12.jpg', 'photos/2026-12-25-christmas-klcc/06.jpg', 'photos/2026-12-25-christmas-klcc/14.jpg'],
    },
    {
      title: 'Kuala Selangor', date: '2026-12-26', emoji: '🩵',
      theme: { name: 'Baby blue', color: '#a9c3e6' },
      place: 'Kuala Selangor',
      photos: ['photos/2026-12-26-kuala-selangor/02.jpg', 'photos/2026-12-26-kuala-selangor/03.jpg', 'photos/2026-12-26-kuala-selangor/07.jpg'],
    },
  ],

  // The Reel: chapters of polaroids, oldest first. Each photo: src, caption (under
  // the photo), note (on the back, tap to flip), favourite: true (shown bigger),
  // reel: true (hangs in the reel; the rest wait in the album. None marked = all hang).
  // Albums: every chapter is one on the shelf, in the theme colour of the date memo with
  // the same `date` (or its own `color`). Chapters next to each other with the same `album`
  // name are one date of several days: one album, its spine fading through the colours.
  // After adding photos, run: python us/tools/photos.py small
  // The note above the reel types itself out while you move through that chapter.
  chapters: [
    {
      title: 'Before the dates',
      note: 'before the dates: the very first picture you ever sent me, and you, being proud-worthy as always.',
      photos: [
        { src: 'photos/before/39.jpg', caption: 'the first pic of me',  note: 'the very first picture of me you ever sent me hehe' },
        { src: '../be_mine/2.jpeg',    caption: 'my favourite',         note: 'the day you nicknamed me "suami idaman" AHAHAHAH', reel: true },
        { src: '../be_mine/3.jpeg',    caption: 'that smile tho',       note: 'this one lives rent-free in my head', reel: true },
        { src: '../be_mine/8.jpeg',    caption: 'my cutie ♡',           note: 'my favourite face in the whole world' },
        { src: '../be_mine/7.jpeg',    caption: 'so proud of you',      note: 'look at you up there, i’ll always be proud of you', reel: true },
        { src: 'photos/before/02.jpg', caption: 'penat, still cute',    note: 'you look so penat here, and still the prettiest one in the photo' },
        { src: 'photos/before/03.jpg', caption: 'me at the symposium', note: 'me at the symposium hehehe' },
        { src: 'photos/before/23.jpg', caption: 'segak, apparently',    note: 'your favourite photo of me, the one you said i look segak in eheheh', reel: true },
      ],
    },
    {
      title: 'First date · 26 September',
      date: '2026-09-26',
      note: 'our first date: malatang at Four Seasons, a Grab to Watsons, my flowers, and meeting Mama and Baba for the first time.',
      photos: [
        { src: 'photos/2026-09-26-first-date/40.jpg', caption: 'otw ♡',               note: 'otw to our first date ehhehhehe' },
        { src: 'photos/2026-09-26-first-date/26.jpg', caption: 'before the date',     note: 'taken before our date, and you look stunning' },
        { src: 'photos/2026-09-26-first-date/32.jpg', caption: 'malatang at 4 seasons', note: 'our first date, over malatang at Four Seasons' },
        { src: 'photos/2026-09-26-first-date/33.jpg', caption: 'feat. capybara',      note: 'malatang at Four Seasons, featuring the capybara in my bag' },
        { src: 'photos/2026-09-26-first-date/34.jpg', caption: 'you & malatang',      note: 'malatang at Four Seasons' },
        { src: 'photos/2026-09-26-first-date/35.jpg', caption: 'gorgeous',            note: 'you look gorgeous here. and sayang, you deleted the candid one before this 😤', reel: true },
        { src: 'photos/2026-09-26-first-date/38.jpg', caption: 'alololololo',         note: 'alololololo omelnya dia, ayunya dia ♡' },
        { src: 'photos/2026-09-26-first-date/29.jpg', caption: 'grab to watsons',    note: 'in the Grab to Watsons' },
        { src: 'photos/2026-09-26-first-date/30.jpg', caption: 'still in the grab',   note: 'in the Grab to Watsons', reel: true },
        { src: 'photos/2026-09-26-first-date/31.jpg', caption: 'forever',             note: 'in the Grab to Watsons. you were so stunningly gorgeous, i wanted to be with you forever the moment i took this', favourite: true, reel: true },
        { src: 'photos/2026-09-26-first-date/27.jpg', caption: 'in Baba’s car',       note: 'in Baba’s car, on the way to send you home. the first time you met Mama and Baba' },
        { src: 'photos/2026-09-26-first-date/22.jpg', caption: 'my flowers ♡',        note: 'right after our first date, with the flowers i gave you', reel: true },
        { src: 'photos/2026-09-26-first-date/25.jpg', caption: 'you + flowers',       note: 'right after our first date, with the flowers i gave you' },
        { src: 'photos/2026-09-26-first-date/28.jpg', caption: 'posted ♡',            note: 'you posted these right after our first date, with my flowers' },
      ],
    },
    {
      title: 'Second date · 29 September',
      date: '2026-09-29',
      note: 'a surprise dinner for my gaji naik: Mama and Baba, two kuali for you, and the first time we held hands.',
      photos: [
        { src: 'photos/2026-09-29-second-date/04.jpg', caption: 'waiting',              note: 'so gorgeous here, waiting for Mama and Baba' },
        { src: 'photos/2026-09-29-second-date/05.jpg', caption: 'still waiting',        note: 'so gorgeous here, waiting for Mama and Baba' },
        { src: 'photos/2026-09-29-second-date/10.jpg', caption: 'the love of my life',  note: 'the most gorgeous woman to have ever existed. literally the love of my life', favourite: true, reel: true },
        { src: 'photos/2026-09-29-second-date/08.jpg', caption: 'by Mama',              note: 'Mama took this photo of us' },
        { src: 'photos/2026-09-29-second-date/11.jpg', caption: 'by Mama, again',       note: 'Mama took this one too' },
        { src: 'photos/2026-09-29-second-date/17.jpg', caption: 'and again ♡',          note: 'Mama could not stop taking photos of us', reel: true },
        { src: 'photos/2026-09-29-second-date/14.jpg', caption: 'my whole family',      note: 'my whole family and the love of my life, at one table', reel: true },
        { src: 'photos/2026-09-29-second-date/07.jpg', caption: 'with me hehe',         note: 'hehehe, with me' },
        { src: 'photos/2026-09-29-second-date/06.jpg', caption: 'after the date',       note: 'gorgeous, after the date' },
        { src: 'photos/2026-09-29-second-date/16.jpg', caption: 'outside your house',   note: 'right outside your house, sebelum kena jerit HAHAHAHAHA', reel: true },
        { src: 'photos/2026-09-29-second-date/20.jpg', caption: 'cute',                 note: 'outside your house sebelum kena jerit, and you look so cute' },
        { src: 'photos/2026-09-29-second-date/21.jpg', caption: 'omel',                 note: 'omel, right outside your house, sebelum kena jerit HAHAHAHAHA' },
      ],
    },
    {
      title: 'October 2026',
      note: 'after the dates: you at class, cantik meletops, in the photo that made Nenek say comel.',
      photos: [
        { src: 'photos/2026-10/01.jpg', caption: 'cantik meletops', note: 'you at class, gorgeous. this is the photo Nenek saw when she said you are comel ♡' },
      ],
    },
    // TODO Adam: captions from here down are drafts. Rewrite them in your own words.
    {
      title: 'Third date · 4 October',
      date: '2026-10-04',
      note: 'our third date, all in black: photobooths, Verity, mala, books, and the bus stop at Surian.',
      photos: [
        { src: 'photos/2026-10-04-third-date/01.jpg', caption: 'breakfast date', note: 'you, before the day even started' },
        { src: 'photos/2026-10-04-third-date/02.jpg', caption: 'simple things in life', note: 'me, across the table from you' },
        { src: 'photos/2026-10-04-third-date/03.jpg', caption: 'photobooth no. 1', note: 'our first photobooth strip' },
        { src: 'photos/2026-10-04-third-date/04.jpg', caption: 'on the mrt', note: 'on the MRT, and very happy about it', reel: true },
        { src: 'photos/2026-10-04-third-date/05.jpg', caption: 'that ribbon', note: 'the white ribbon on your tudung' },
        { src: 'photos/2026-10-04-third-date/06.jpg', caption: 'verity', note: 'at the cinema for Verity' },
        { src: 'photos/2026-10-04-third-date/07.jpg', caption: 'waiting for mala', note: 'me, waiting for the food' },
        { src: 'photos/2026-10-04-third-date/08.jpg', caption: 'mala time', note: 'caught you mid-bite' },
        { src: 'photos/2026-10-04-third-date/09.jpg', caption: 'book people', note: 'the two of us and a lot of books' },
        { src: 'photos/2026-10-04-third-date/10.jpg', caption: 'bookxcess', note: 'at BookXcess', reel: true },
        { src: 'photos/2026-10-04-third-date/11.jpg', caption: 'the sign says it', note: 'the sign says: the prettiest girl in Malaysia. correct.', favourite: true, reel: true },
        { src: 'photos/2026-10-04-third-date/12.jpg', caption: 'too cool', note: 'you, too cool for the flower wall' },
        { src: 'photos/2026-10-04-third-date/13.jpg', caption: 'mirror check', note: 'at the photobooth, take two' },
        { src: 'photos/2026-10-04-third-date/14.jpg', caption: 'photobooth no. 2', note: 'sunglasses, animal hats, zero shame' },
        { src: 'photos/2026-10-04-third-date/15.jpg', caption: 'surian', note: 'you at the Surian bus stop' },
        { src: 'photos/2026-10-04-third-date/16.jpg', caption: 'bus stop selfie', note: 'waiting together', reel: true },
        { src: 'photos/2026-10-04-third-date/17.jpg', caption: 'going home', note: 'on the way home, still smiling' },
      ],
    },
    {
      title: 'Dinner · 10 October',
      date: '2026-10-10',
      note: 'a quiet dinner, just us.',
      photos: [
        { src: 'photos/2026-10-10-dinner/01.jpg', caption: 'hi, you', note: 'you, at dinner' },
        { src: 'photos/2026-10-10-dinner/02.jpg', caption: 'me & my naan', note: 'me, very happy to be there' },
        { src: 'photos/2026-10-10-dinner/03.jpg', caption: 'holding hands', note: 'your hand in mine, over dinner', favourite: true },
      ],
    },
    {
      title: 'Purple day · 17 October',
      date: '2026-10-17',
      note: 'you in purple, and blue flowers for you.',
      photos: [
        { src: 'photos/2026-10-17-purple/01.jpg', caption: 'waiting for you', note: 'me at FamilyMart. look closely, you are behind me' },
        { src: 'photos/2026-10-17-purple/02.jpg', caption: 'purple suits you', note: 'you, in purple' },
        { src: 'photos/2026-10-17-purple/03.jpg', caption: 'looking away', note: 'you, pretending there is no camera' },
        { src: 'photos/2026-10-17-purple/04.jpg', caption: 'blue flowers', note: 'the flowers i gave you' },
        { src: 'photos/2026-10-17-purple/05.jpg', caption: 'us, that day', note: 'the two of us, after everything', favourite: true },
      ],
    },
    {
      title: 'Clayface night · 31 October',
      date: '2026-10-31',
      note: 'brown again: books, a whole day with Mama and Baba, and Clayface at ten to midnight.',
      photos: [
        { src: 'photos/2026-10-31-clayface/01.jpg', caption: 'passenger princess', note: 'you, in the car' },
        { src: 'photos/2026-10-31-clayface/02.jpg', caption: 'back seat us', note: 'the two of us in the back seat', favourite: true, reel: true },
        { src: 'photos/2026-10-31-clayface/03.jpg', caption: 'art girl', note: 'you, looking at the Tokyoiter posters' },
        { src: 'photos/2026-10-31-clayface/04.jpg', caption: 'pretty at the mall', note: 'you, just standing there being pretty' },
        { src: 'photos/2026-10-31-clayface/05.jpg', caption: 'history section', note: 'you in the history section', reel: true },
        { src: 'photos/2026-10-31-clayface/06.jpg', caption: 'my section', note: 'me, also in the history section' },
        { src: 'photos/2026-10-31-clayface/07.jpg', caption: 'spot the mirror', note: 'find us in the mirror' },
        { src: 'photos/2026-10-31-clayface/08.jpg', caption: 'grand entrance', note: 'you and the fancy lift lobby' },
        { src: 'photos/2026-10-31-clayface/09.jpg', caption: 'with mama & baba', note: 'eating with Mama and Baba', reel: true },
        { src: 'photos/2026-10-31-clayface/10.jpg', caption: 'and dinner too', note: 'and again, with Mama and Baba' },
        { src: 'photos/2026-10-31-clayface/11.jpg', caption: 'clayface', note: 'the movie of the night' },
        { src: 'photos/2026-10-31-clayface/12.jpg', caption: '11.50 pm', note: 'the late show, the two of us', reel: true },
      ],
    },
    {
      title: 'Blue on blue · 1 November',
      date: '2026-11-01',
      note: 'matching blue without even trying, a ribbon on your tudung, and a long drive.',
      photos: [
        { src: 'photos/2026-11-01-blue-scarf/01.jpg', caption: 'back seat, again', note: 'the two of us in the car', favourite: true, reel: true },
        { src: 'photos/2026-11-01-blue-scarf/02.jpg', caption: 'road trip face', note: 'you, prettier than the view' },
        { src: 'photos/2026-11-01-blue-scarf/03.jpg', caption: 'i brought a book', note: 'me, reading. well, trying to', reel: true },
        { src: 'photos/2026-11-01-blue-scarf/04.jpg', caption: 'the ribbon', note: 'the blue ribbon on your tudung', reel: true },
        { src: 'photos/2026-11-01-blue-scarf/05.jpg', caption: 'sunny', note: 'the two of us in the sun', reel: true },
        { src: 'photos/2026-11-01-blue-scarf/06.jpg', caption: 'parking lot date', note: 'every place is a date with you' },
        { src: 'photos/2026-11-01-blue-scarf/07.jpg', caption: 'stop looking at me', note: 'no, actually, keep looking' },
      ],
    },
    {
      title: 'All black · 7 November',
      date: '2026-11-07',
      note: 'black denim, red bag, a giant carrot, and you.',
      photos: [
        { src: 'photos/2026-11-07-black-denim/01.jpg', caption: 'there you are', note: 'the two of us, finally' },
        { src: 'photos/2026-11-07-black-denim/02.jpg', caption: 'lunch with a view', note: 'you and your lunch' },
        { src: 'photos/2026-11-07-black-denim/03.jpg', caption: 'all black', note: 'matching again', reel: true },
        { src: 'photos/2026-11-07-black-denim/04.jpg', caption: 'hold my hand', note: 'holding your hand through the crowd' },
        { src: 'photos/2026-11-07-black-denim/05.jpg', caption: 'new best friend', note: 'you and a very big plushie' },
        { src: 'photos/2026-11-07-black-denim/06.jpg', caption: 'the carrot', note: 'you and the carrot', reel: true },
        { src: 'photos/2026-11-07-black-denim/07.jpg', caption: 'on the train', note: 'us, on the train' },
        { src: 'photos/2026-11-07-black-denim/08.jpg', caption: 'mirror check', note: 'you, being gorgeous in a mirror' },
        { src: 'photos/2026-11-07-black-denim/09.jpg', caption: 'smile', note: 'me smiling, because you' },
        { src: 'photos/2026-11-07-black-denim/10.jpg', caption: 'that look', note: 'us, looking at each other', favourite: true, reel: true },
        { src: 'photos/2026-11-07-black-denim/11.jpg', caption: 'mall boy', note: 'me, on bag duty' },
        { src: 'photos/2026-11-07-black-denim/12.jpg', caption: 'window seat', note: 'you, looking out' },
        { src: 'photos/2026-11-07-black-denim/13.jpg', caption: 'ride with me', note: 'the two of us in the car' },
        { src: 'photos/2026-11-07-black-denim/14.jpg', caption: 'end of the day', note: 'still smiling', reel: true },
      ],
    },
    {
      title: 'KL, day 1 · 13 November',
      date: '2026-11-13',
      album: 'Three days in KL',
      albumNote: 'one date, three days, three colours: chocolate brown, elegant blue, all black.',
      note: 'day one, chocolate brown: roses on the train, then mala hotpot at IOI Mall.',
      photos: [
        { src: 'photos/2026-11-13-day-1-brown/03.jpg', caption: 'you & your roses', note: 'you and the roses i gave you' },
        { src: 'photos/2026-11-13-day-1-brown/04.jpg', caption: 'off we go', note: 'day one, on the train', favourite: true, reel: true },
        { src: 'photos/2026-11-13-day-1-brown/05.jpg', caption: 'we made it', note: 'with all our bags' },
        { src: 'photos/2026-11-13-day-1-brown/06.jpg', caption: 'in the reflection', note: 'us, in the platform doors' },
        { src: 'photos/2026-11-13-day-1-brown/07.jpg', caption: 'mala, again', note: 'mala hotpot at IOI Mall', reel: true },
        { src: 'photos/2026-11-13-day-1-brown/08.jpg', caption: 'ready to eat', note: 'me and my very big bowl' },
        { src: 'photos/2026-11-13-day-1-brown/09.jpg', caption: 'pretty with mala', note: 'you and your mala' },
        { src: 'photos/2026-11-13-day-1-brown/01.jpg', caption: 'apron on', note: 'apron and all' },
        { src: 'photos/2026-11-13-day-1-brown/02.jpg', caption: 'dinner, day one', note: 'me and a very big plate of noodles' },
      ],
    },
    {
      title: 'KL, day 2 · 14 November',
      date: '2026-11-14',
      album: 'Three days in KL',
      note: 'day two, elegant blue: Menara Mustapha Kamal, Cafe Hetam, ice skating, a shark, and dinner with Mama and Baba.',
      photos: [
        { src: 'photos/2026-11-14-day-2-blue/01.jpg', caption: 'lift selfie', note: 'matching blue in the lift' },
        { src: 'photos/2026-11-14-day-2-blue/02.jpg', caption: 'at the gate', note: 'you, at the big gate' },
        { src: 'photos/2026-11-14-day-2-blue/03.jpg', caption: 'my turn', note: 'you took this one of me' },
        { src: 'photos/2026-11-14-day-2-blue/04.jpg', caption: 'that smile', note: 'you, smiling over lunch' },
        { src: 'photos/2026-11-14-day-2-blue/05.jpg', caption: 'lunch date', note: 'lunch, across from you' },
        { src: 'photos/2026-11-14-day-2-blue/06.jpg', caption: 'garden girl', note: 'you in the little garden' },
        { src: 'photos/2026-11-14-day-2-blue/07.jpg', caption: 'G for gorgeous', note: 'the big G wall. G for gorgeous' },
        { src: 'photos/2026-11-14-day-2-blue/08.jpg', caption: 'spot us', note: 'find us in the mirror' },
        { src: 'photos/2026-11-14-day-2-blue/09.jpg', caption: 'on the steps', note: 'sitting pretty on the brick steps' },
        { src: 'photos/2026-11-14-day-2-blue/10.jpg', caption: 'cafe hetam', note: 'you at the door of Cafe Hetam' },
        { src: 'photos/2026-11-14-day-2-blue/11.jpg', caption: 'one leg up', note: 'pure happiness, one leg up' },
        { src: 'photos/2026-11-14-day-2-blue/12.jpg', caption: 'hetam selfie', note: 'the two of us at Cafe Hetam', reel: true },
        { src: 'photos/2026-11-14-day-2-blue/13.jpg', caption: 'locker selfie', note: 'at the ice rink' },
        { src: 'photos/2026-11-14-day-2-blue/14.jpg', caption: 'mirror, mirror', note: 'the prettiest one in the mirror' },
        { src: 'photos/2026-11-14-day-2-blue/15.jpg', caption: 'new friend', note: 'you made a friend' },
        { src: 'photos/2026-11-14-day-2-blue/16.jpg', caption: 'at the curve', note: 'you at The Curve' },
        { src: 'photos/2026-11-14-day-2-blue/17.jpg', caption: 'on ice ♡', note: 'ice skating together', favourite: true, reel: true },
        { src: 'photos/2026-11-14-day-2-blue/18.jpg', caption: 'lift, again', note: 'another lift, another mirror' },
        { src: 'photos/2026-11-14-day-2-blue/19.jpg', caption: 'waiting for the mrt', note: 'on the platform at Surian' },
        { src: 'photos/2026-11-14-day-2-blue/20.jpg', caption: 'book girl', note: 'you, among the books' },
        { src: 'photos/2026-11-14-day-2-blue/21.jpg', caption: 'you & the shark', note: 'you and the IKEA shark' },
        { src: 'photos/2026-11-14-day-2-blue/22.jpg', caption: 'all of us', note: 'dinner with Mama and Baba' },
      ],
    },
    {
      title: 'KL, day 3 · 15 November',
      date: '2026-11-15',
      album: 'Three days in KL',
      note: 'day three, all black: TRX, Volume, and our last day together, this time.',
      photos: [
        { src: 'photos/2026-11-15-day-3-black/01.jpg', caption: 'all black', note: 'matching black, day three' },
        { src: 'photos/2026-11-15-day-3-black/02.jpg', caption: 'two thumbs up', note: 'me, very happy to be there' },
        { src: 'photos/2026-11-15-day-3-black/03.jpg', caption: 'coffee wall', note: 'you and the Bacha Coffee wall' },
        { src: 'photos/2026-11-15-day-3-black/04.jpg', caption: 'trx', note: 'you, outside The Exchange TRX' },
        { src: 'photos/2026-11-15-day-3-black/05.jpg', caption: 'hungry?', note: 'at Volume, and yes, hungry' },
        { src: 'photos/2026-11-15-day-3-black/06.jpg', caption: 'choosing', note: 'you, reading the menu very seriously' },
        { src: 'photos/2026-11-15-day-3-black/07.jpg', caption: 'us, at volume', note: 'the two of us at Volume', favourite: true, reel: true },
        { src: 'photos/2026-11-15-day-3-black/08.jpg', caption: 'look up', note: 'mirror selfie, from above' },
        { src: 'photos/2026-11-15-day-3-black/09.jpg', caption: 'now playing', note: 'you, headphones on, record spinning', reel: true },
        { src: 'photos/2026-11-15-day-3-black/10.jpg', caption: 'on the train', note: 'me smiling, you looking up' },
        { src: 'photos/2026-11-15-day-3-black/11.jpg', caption: 'train selfie', note: 'you, on the train' },
      ],
    },
    {
      title: 'Your AGM · 21 November',
      date: '2026-11-21',
      album: 'Your AGM weekend',
      albumNote: 'your big day in blue, and the day after in red.',
      note: 'your big day at Dewan Seri Tanjung, matching blue, and me being proud of you the whole time.',
      photos: [
        { src: 'photos/2026-11-21-agm/01.jpg', caption: 'blue skies', note: 'you, matching the sky' },
        { src: 'photos/2026-11-21-agm/02.jpg', caption: 'so pretty', note: 'the prettiest one in the room' },
        { src: 'photos/2026-11-21-agm/03.jpg', caption: 'on the mic', note: 'you at the podium. so proud of you', reel: true },
        { src: 'photos/2026-11-21-agm/04.jpg', caption: 'window light', note: 'you, by the window' },
        { src: 'photos/2026-11-21-agm/05.jpg', caption: 'centre stage', note: 'you and all the flowers' },
        { src: 'photos/2026-11-21-agm/06.jpg', caption: 'matching', note: 'the two of us in blue', reel: true },
        { src: 'photos/2026-11-21-agm/07.jpg', caption: 'heart hands', note: 'we made a heart', favourite: true, reel: true },
        { src: 'photos/2026-11-21-agm/08.jpg', caption: 'dewan seri tanjung', note: 'right outside the hall' },
        { src: 'photos/2026-11-21-agm/09.jpg', caption: 'selfie time', note: 'one selfie by the door' },
        { src: 'photos/2026-11-21-agm/10.jpg', caption: 'look at you', note: 'me looking at you, as always' },
        { src: 'photos/2026-11-21-agm/11.jpg', caption: 'under the lamp', note: 'under the lamp post' },
        { src: 'photos/2026-11-21-agm/12.jpg', caption: 'fisheye', note: 'you in fisheye' },
        { src: 'photos/2026-11-21-agm/13.jpg', caption: 'tilt', note: 'you, tilted' },
      ],
    },
    {
      title: 'Tanjung Malim · 22 November',
      date: '2026-11-22',
      album: 'Your AGM weekend',
      note: 'the day after your AGM: a silly hat, a shark, and you waving me goodbye.',
      photos: [
        { src: 'photos/2026-11-22-tanjung-malim/01.jpg', caption: 'tour guide', note: 'you, presenting the tray shelf' },
        { src: 'photos/2026-11-22-tanjung-malim/02.jpg', caption: 'hat too big', note: 'you and a hat that ate your face', reel: true },
        { src: 'photos/2026-11-22-tanjung-malim/03.jpg', caption: 'shark on duty', note: 'you, the shark, and platform 3' },
        { src: 'photos/2026-11-22-tanjung-malim/04.jpg', caption: 'bye bye', note: 'you, waving me off. i hate this part', favourite: true, reel: true },
      ],
    },
    {
      title: 'KLCC · 25 December',
      date: '2026-12-25',
      album: 'KLCC & Kuala Selangor',
      albumNote: 'cream for KLCC and Khan at midnight, then baby blue all the way to Kuala Selangor.',
      note: 'cream on cream: nasi lemak, KLCC, your little presents on the table, and Khan at midnight.',
      photos: [
        { src: 'photos/2026-12-25-christmas-klcc/01.jpg', caption: 'nasi lemak first', note: 'first stop: nasi lemak' },
        { src: 'photos/2026-12-25-christmas-klcc/02.jpg', caption: 'after makan', note: 'the two of us after makan' },
        { src: 'photos/2026-12-25-christmas-klcc/03.jpg', caption: 'klcc over there', note: 'you, and the towers behind' },
        { src: 'photos/2026-12-25-christmas-klcc/04.jpg', caption: 'back seat again', note: 'the two of us on the road', reel: true },
        { src: 'photos/2026-12-25-christmas-klcc/05.jpg', caption: 'that face', note: 'you in the car' },
        { src: 'photos/2026-12-25-christmas-klcc/06.jpg', caption: 'tiny you, big towers', note: 'find Alvy', reel: true },
        { src: 'photos/2026-12-25-christmas-klcc/07.jpg', caption: 'you & george', note: 'you and George Russell' },
        { src: 'photos/2026-12-25-christmas-klcc/08.jpg', caption: 'menu time', note: 'you, ready to order' },
        { src: 'photos/2026-12-25-christmas-klcc/09.jpg', caption: 'all your things', note: 'you and your little collection' },
        { src: 'photos/2026-12-25-christmas-klcc/10.jpg', caption: 'mirror us', note: 'matching cream' },
        { src: 'photos/2026-12-25-christmas-klcc/11.jpg', caption: 'peace', note: 'peace' },
        { src: 'photos/2026-12-25-christmas-klcc/12.jpg', caption: 'waiting for the movie', note: 'before Khan', favourite: true, reel: true },
        { src: 'photos/2026-12-25-christmas-klcc/13.jpg', caption: 'hehe', note: 'me laughing, you pouting' },
        { src: 'photos/2026-12-25-christmas-klcc/14.jpg', caption: 'khan, 12 am', note: 'the midnight show, the two of us', reel: true },
        { src: 'photos/2026-12-25-christmas-klcc/15.jpg', caption: 'goodnight, kl', note: 'the end of a very good day' },
      ],
    },
    {
      title: 'Kuala Selangor · 26 December',
      date: '2026-12-26',
      album: 'KLCC & Kuala Selangor',
      note: 'baby blue this time, on the road to Kuala Selangor.',
      photos: [
        { src: 'photos/2026-12-26-kuala-selangor/01.jpg', caption: 'on the road', note: 'the two of us in the car', reel: true },
        { src: 'photos/2026-12-26-kuala-selangor/02.jpg', caption: 'blue & blue', note: 'matching blue, as usual' },
        { src: 'photos/2026-12-26-kuala-selangor/03.jpg', caption: 'that smile', note: 'this smile. this one.', favourite: true, reel: true },
        { src: 'photos/2026-12-26-kuala-selangor/04.jpg', caption: 'baby blue', note: 'you, in baby blue' },
        { src: 'photos/2026-12-26-kuala-selangor/05.jpg', caption: 'caught laughing', note: 'you, by the window', reel: true },
        { src: 'photos/2026-12-26-kuala-selangor/06.jpg', caption: 'kuala selangor', note: 'we made it' },
        { src: 'photos/2026-12-26-kuala-selangor/07.jpg', caption: 'blue hour', note: 'you, at blue hour', reel: true },
      ],
    },
  ],
  // Blank polaroids at the end of the reel. New photos push them further along.
  yetToBeMade: 5,

  // Letters. `body` is a list of paragraphs. A letter with no body shows as sealed.
  // `photos` (optional) are scattered around the letter when it opens; leave it out
  // to use every photo from the reel.
  letters: [
    {
      title: 'The letter that started it', from: 'Adam', to: 'Alvy', date: '27 September 2026',
      sign: 'yours, now and forever,',
      link: '../be_mine.html', linkText: 'read the whole letter',
      body: [
        'Ever since I stumbled onto your very first thread post, all I have wanted is to be yours, and my heart still feels that way every single day.',
        'Somewhere along the way you became my favourite part of every day. Your voice is my comfort, and hearing it is the sweetest way to unwind at the end of a long day.',
        'That date was only the first of thousands of dates, and the first of millions of memories I want to make with you.',
      ],
    },
    { title: 'Open when you miss me',      from: 'Adam', to: 'Alvy', sealed: 'still being written' },
    { title: 'Open when you can’t sleep',  from: 'Adam', to: 'Alvy', sealed: 'still being written' },
    { title: 'Open when we fight',         from: 'Adam', to: 'Alvy', sealed: 'still being written' },
    { title: 'Your turn',                  from: 'Alvy', to: 'Adam', sealed: 'waiting for your words' },
  ],

  // Promises from the letter. Set done: true when one is kept for good.
  promises: [
    { text: 'one day I will buy you things without you ever feeling guilty, because I am your man and I will be your provider' },
    { text: 'I will be there for you, all the time' },
    { text: 'I will be the one you call when you have a nightmare' },
    { text: 'I will never be mad at you like the me in that dream you had before our first date' },
  ],

  // Things to do together. A starter list: edit freely.
  bucket: [
    { text: 'a hundred more photos like the ones in the reel' },
    { text: 'malatang, again and again' },
    { text: 'our first trip, just the two of us' },
    { text: 'build our own zoo together, with real live capybaras 🍊' },
    { text: 'open a sanctuary for stray dogs' },
    { text: 'let you do my makeup, full glam, no complaints 💄' },
    { text: 'the great waxing competition after our wedding: cabut bulu, whoever says sakit first kalah hahahaha' },
    { text: 'triplets. she wanted twins, now she wants triplets, so triplets it is 😂 👶👶👶' },
  ],

  // Our future home, as specified by Alvy: a dollhouse seen from the front, top floor
  // first. art: the little drawing in the room (crib, adamStudy, safaStudy, bath, gym,
  // kitchen, door). wide: how much wider than a normal room. her: her words.
  // wishes: tick them off when the real house has them.
  home: {
    name: 'Rumah Adam & Alvy',
    floors: [
      [
        { id: 'triplet-1', name: 'Triplet 1', art: 'crib', her: 'tiga bilik anak, for the triplets', wishes: [{ text: 'a room of their own' }] },
        { id: 'triplet-2', name: 'Triplet 2', art: 'crib', her: 'tiga bilik anak, for the triplets', wishes: [{ text: 'a room of their own' }] },
        { id: 'triplet-3', name: 'Triplet 3', art: 'crib', her: 'tiga bilik anak, for the triplets', wishes: [{ text: 'a room of their own' }] },
      ],
      [
        { id: 'bedroom', name: 'Bilik tidur', art: 'bedroom', wide: 1.2,
          adam: 'our room, connected straight to the bilik mandi',
          wishes: [{ text: 'connected to the bilik mandi' }] },
        { id: 'bath', name: 'Bilik mandi', art: 'bath', wide: 1.4, her: 'ada bathtub, and asing from the children',
          adam: 'and an omnidirectional shower: water from every side (tap the room to run it)',
          wishes: [{ text: 'a bathtub' }, { text: 'separate from the children' }, { text: 'an omnidirectional shower' }] },
      ],
      [
        { id: 'study-adam', name: 'Bilik study Adam', art: 'adamStudy', wide: 1.35, her: 'ada bilik study me',
          adam: 'multiple screens, a bit messy, filled with books and wires, a window, and my guitar',
          wishes: [{ text: 'a study for Adam' }, { text: 'multiple screens' }, { text: 'a window' }, { text: 'books (and wires) everywhere' }, { text: 'my guitar on a stand' }],
          credit: { text: 'Guitar photo: Lightburst, CC BY-SA 4.0, Wikimedia Commons ↗', url: 'https://commons.wikimedia.org/wiki/File:1958_Fender_Stratocaster.jpg' } },
        { id: 'study-safa', name: 'Bilik study Safa', art: 'safaStudy', wide: 1.8,
          her: 'mini library, coffee machine, and a couch. susunan buku kena menegak and mendatar',
          adam: 'and a study table for her',
          wishes: [{ text: 'a mini library' }, { text: 'books standing up and lying down' }, { text: 'a coffee machine' }, { text: 'a couch' }, { text: 'a study table' }] },
      ],
      [
        { id: 'kitchen', name: 'Dapur', art: 'kitchen', wide: 1.5, her: 'ada oven and microwave', wishes: [{ text: 'an oven' }, { text: 'a microwave' }] },
        { id: 'gym', name: 'Bilik gym', art: 'gym', her: 'bilik gym', wishes: [{ text: 'a home gym' }] },
        { id: 'door', name: 'Pintu depan', art: 'door', wide: .8, note: 'welcome home ♡' },
      ],
    ],
  },

  // Countdowns on top of the automatic ones (next monthiversary, next anniversary,
  // and any upcoming date memo).
  // date: 'YYYY-MM-DD' or a full ISO date. Past dates hide themselves.
  countdowns: [
    // { label: 'Next date', date: '2026-10-10' },
  ],

  // Songs that remind me of us, played from the record. The one marked `reel: true`
  // is the crank's music box: it plays while the reel moves.
  // src: an mp3 in us/songs/. A song with no file but a `link` (Spotify, YouTube)
  // opens the link instead. `note` is the handwritten line beside it.
  songs: [
    { title: 'Stuck with U', artist: 'Ariana Grande & Justin Bieber', src: 'songs/stuck-with-u.mp3', note: 'our song ♡' },
    { title: 'Kota Ini Tak Sama Tanpamu', artist: 'Nadhif Basalamah', src: 'songs/kota-ini-tak-sama-tanpamu.mp3', note: '' },
    { title: 'Semua Aku Dirayakan', artist: 'Nadin Amizah', src: 'songs/semua-aku-dirayakan.mp3', note: '', reel: true },
    // { title: '', artist: '', src: 'songs/....mp3', note: '' },
    // { title: '', artist: '', link: 'https://open.spotify.com/track/...', note: '' },
  ],
  // the record crackle layered under whatever is playing
  crackle: 'songs/vinyl.mp3',
};
