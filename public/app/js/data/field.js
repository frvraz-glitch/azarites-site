// Field: "Your Path". A guided journey from identity to vision, mission, calling, assignment, goals and the next step.
// Inspired by two models, reworked under Scripture:
//   - CHAZOWN (Craig Groeschel): look at your values, your story (good and hard) and your gifts to see God's vision for your life.
//   - IKIGAI (a Japanese idea of "a reason for being"): four overlapping questions, used here as a Purpose Map with God at the centre.
// Each module: short teaching, Scripture to read in context, and a few questions. Answers are saved and gathered into "My Blueprint".
// A prompt with `bp` feeds that line of the Blueprint.

export const STAGES = [
  { id: 'identity', n: 1, name: 'Identity', q: 'Who am I in Christ?', color: '#b3a4f0',
    blurb: 'Your calling starts with who you are, not what you do. Begin here.' },
  { id: 'vision', n: 2, name: 'Vision', q: 'Where is God leading my life?', color: '#FFFFFF',
    blurb: 'Look at your values, your story and your gifts, then picture the life God may be leading you toward.' },
  { id: 'mission', n: 3, name: 'Mission', q: 'Why am I here, today?', color: '#e39a6a',
    blurb: 'The mission every Christian shares, then your own mission in one sentence.' },
  { id: 'calling', n: 4, name: 'Calling', q: 'What am I made for?', color: '#7db4e0',
    blurb: 'Called first to Someone, then to something. Map where your gifts meet real needs.' },
  { id: 'assignment', n: 5, name: 'Assignment', q: 'What has God put in my hand right now?', color: '#9ccf9f',
    blurb: 'Your calling is lifelong. Your assignment is for this season, with these people, in this place.' },
  { id: 'goals', n: 6, name: 'Goals', q: 'What will I aim for?', color: '#e08a9c',
    blurb: 'One simple goal for each pillar, each with a first step.' },
  { id: 'forward', n: 7, name: 'Move forward', q: 'What is my next step?', color: '#8cc4e8',
    blurb: 'One small step a week, a weekly rest and review, and grace when you slip.' },
];

export const VALUES = ['Faith', 'Love', 'Integrity', 'Humility', 'Family', 'Generosity', 'Courage', 'Service', 'Faithfulness',
  'Honesty', 'Compassion', 'Joy', 'Peace', 'Wisdom', 'Hospitality', 'Justice', 'Creativity', 'Excellence', 'Health',
  'Growth', 'Perseverance', 'Stewardship', 'Gratitude', 'Purity', 'Patience', 'Kindness', 'Friendship', 'Learning'];

// Gifts named in Scripture (Romans 12:6–8, 1 Corinthians 12:4–11 and 28, Ephesians 4:11, 1 Peter 4:9–11, Exodus 31:1–5).
export const GIFTS = [
  ['Serving', 'Romans 12:7'], ['Teaching', 'Romans 12:7'], ['Encouraging', 'Romans 12:8'], ['Giving', 'Romans 12:8'],
  ['Leading', 'Romans 12:8'], ['Mercy', 'Romans 12:8'], ['Wisdom', '1 Corinthians 12:8'], ['Knowledge', '1 Corinthians 12:8'],
  ['Faith', '1 Corinthians 12:9'], ['Helping', '1 Corinthians 12:28'], ['Organising', '1 Corinthians 12:28'],
  ['Hospitality', '1 Peter 4:9'], ['Sharing the gospel', 'Ephesians 4:11'], ['Shepherding', 'Ephesians 4:11'],
  ['Craft and making', 'Exodus 31:3'],
];

export const MODULES = [
  // ---------- 1. Identity ----------
  { id: 'loved', stage: 'identity', title: 'Loved before you do anything', min: 8,
    teach: [
      'Before Jesus preached a sermon or did a miracle, the Father said: "This is My beloved Son, in whom I am well pleased." He was loved before He did anything.',
      'In Christ, the same is true of you. You are not working for God\'s love; you are working from it. Grace comes first, and good works follow (Ephesians 2:8–10).',
      'So before we talk about vision or goals, we settle this: who does God say you are?',
    ],
    read: ['Matthew 3:16-17', 'Ephesians 2:8-10', '1 John 3:1'],
    prompts: [
      { id: 'id_worth', q: 'What do you usually feel makes you valuable?', hint: 'Be honest. Work, looks, being needed, being liked, doing well…' },
      { id: 'id_says', q: 'Read the verses above. What does God say about you there?', hint: 'Write what you notice in your own words.' },
      { id: 'id_statement', q: 'Finish this sentence: "In Christ, I am…"', hint: 'For example: "…a loved child of God, forgiven and free, made for good works."', bp: 'identity' },
    ] },
  { id: 'eternal', stage: 'identity', title: 'Living with eternity in view', min: 7,
    teach: [
      'Life is short, and it is not all there is. Scripture invites us to look at what is unseen and eternal, and to store up treasure in heaven.',
      'An eternal perspective doesn\'t make today less important. It makes it more important, because small acts of faith and love last forever.',
      'Moses prayed, "So teach us to number our days, that we may gain a heart of wisdom." Let\'s do that now.',
    ],
    read: ['Psalm 90:12', '2 Corinthians 4:16-18', 'Matthew 6:19-21'],
    prompts: [
      { id: 'et_matter', q: 'If you knew you had one year left, what would matter most to you?' },
      { id: 'et_last', q: 'What are you building, or could you build, that will last into eternity?', hint: 'People, faithfulness, love, the gospel shared…' },
      { id: 'et_stop', q: 'What might you let go of, because it won\'t matter in eternity?' },
    ] },

  // ---------- 2. Vision (CHAZOWN-inspired: values, story, gifts) ----------
  { id: 'values', stage: 'vision', title: 'What matters most: your core values', min: 8, kind: 'values',
    teach: [
      'Your values are what you care about most. They shape every choice, whether you name them or not.',
      'Jesus summed up the whole law in two commands: love God with all you are, and love your neighbour as yourself. Every good value grows from those two roots.',
      'Pick three to five values below that you want to shape your life. Then describe what each looks like on an ordinary day.',
    ],
    read: ['Matthew 22:36-40', 'Micah 6:8'],
    prompts: [
      { id: 'val_how', q: 'For each value you picked, what does it look like on a normal day?', hint: 'e.g. "Generosity: I give my time and money freely, even when no one sees."' },
    ] },
  { id: 'story', stage: 'vision', title: 'Your story: the good and the hard', min: 12,
    teach: [
      'God wastes nothing. The moments that lifted you and the seasons that hurt can both become part of how He uses you to help others.',
      'Joseph was betrayed by his brothers, and years later he could say, "You meant evil against me; but God meant it for good." That took time, and it took God.',
      'Write a few lines for each question. You don\'t need to share this with anyone.',
    ],
    read: ['Genesis 50:20', 'Romans 8:28', '2 Corinthians 1:3-4'],
    care: true,
    prompts: [
      { id: 'st_good', q: 'Name two or three moments that shaped you for good.', hint: 'A person who believed in you, a turning point, a time you saw God at work.' },
      { id: 'st_hard', q: 'Name two or three hard seasons that shaped you.', hint: 'Only what you feel safe to write today.' },
      { id: 'st_use', q: 'How might God use your story to comfort or help someone else?', bp: 'story' },
    ] },
  { id: 'gifts', stage: 'vision', title: 'Your gifts and passions', min: 10, kind: 'gifts',
    teach: [
      'Every follower of Jesus has been given gifts by the Spirit, not for show, but to serve others (1 Peter 4:10).',
      'Gifts often show up in what others thank you for, what comes naturally, and what gives you life. Passions show up in what moves you, what you can\'t stop thinking about, and what breaks your heart.',
      'Tap the gifts you think you may have. If you\'re not sure, ask two people who know you well.',
    ],
    read: ['Romans 12:4-8', '1 Peter 4:10-11', '1 Corinthians 12:4-7'],
    prompts: [
      { id: 'gf_thanks', q: 'What do people thank you for, or come to you for help with?' },
      { id: 'gf_life', q: 'What do you lose track of time doing?' },
      { id: 'gf_burden', q: 'What breaks your heart or stirs you to act?', hint: 'A group of people, a problem in the world, an injustice.', bp: 'burden' },
    ] },
  { id: 'picture', stage: 'vision', title: 'Picture your future: write your vision', min: 12,
    teach: [
      'God told Habakkuk, "Write the vision and make it plain on tablets." That was a prophet recording God\'s word, so our life vision is not new Scripture.',
      'But the principle helps: write down, prayerfully and humbly, the life you believe God is leading you toward, and hold it with open hands. James reminds us to say, "If the Lord wills, we shall live and do this or that."',
      'Picture ten years from now, by God\'s grace, in each pillar. Then sum it up in one or two sentences.',
    ],
    read: ['Habakkuk 2:2-3', 'Proverbs 16:9', 'James 4:13-15'],
    prompts: [
      { id: 'vi_faith', q: 'Faith: in ten years, what is your walk with God like?' },
      { id: 'vi_fitness', q: 'Fitness: how are you caring for your body, mind and rest?' },
      { id: 'vi_family', q: 'Family: who is around you, and how do you love them?' },
      { id: 'vi_field', q: 'Field: what work or service are you giving your life to?' },
      { id: 'vi_statement', q: 'Your vision in one or two sentences.', hint: 'e.g. "By God\'s grace, I will be a joyful, healthy follower of Jesus who loves my family well and helps young people find hope."', bp: 'vision' },
    ] },

  // ---------- 3. Mission ----------
  { id: 'shared', stage: 'mission', title: 'The mission every Christian shares', min: 7,
    teach: [
      'Before you look for your unique mission, remember the one you already have. Every follower of Jesus is called to love God, love people and make disciples.',
      'That mission isn\'t only for pastors. It happens at the kitchen table, at work, in the gym and in your street.',
    ],
    read: ['Matthew 22:37-39', 'Matthew 28:18-20', 'Colossians 3:17'],
    prompts: [
      { id: 'mi_already', q: 'Where are you already loving God and people well?' },
      { id: 'mi_one', q: 'Who is one person you could help to know Jesus better this month?' },
    ] },
  { id: 'statement', stage: 'mission', title: 'Write your mission statement', min: 10,
    teach: [
      'A mission statement says why you get up in the morning, in one clear sentence. Vision is where you\'re heading; mission is what you do every day on the way.',
      'Use this simple shape: "I exist to [what you do] for [who] so that [what changes], for the glory of God."',
    ],
    read: ['Acts 20:24', '1 Corinthians 10:31'],
    prompts: [
      { id: 'ms_do', q: 'What do you do? Pick two or three action words.', hint: 'Encourage, build, teach, heal, serve, create, lead, protect, give…' },
      { id: 'ms_who', q: 'Who do you most want to serve?', hint: 'Your family, young people, the lonely, your workplace, athletes, the poor…' },
      { id: 'ms_change', q: 'What do you hope changes for them?' },
      { id: 'ms_statement', q: 'Put it together: "I exist to…"', bp: 'mission' },
    ] },

  // ---------- 4. Calling (IKIGAI-inspired Purpose Map) ----------
  { id: 'called', stage: 'calling', title: 'Called to Someone, then to something', min: 7,
    teach: [
      'Your first calling is to a Person: Jesus. You were "called into the fellowship of His Son." That calling never changes, whatever your job or season.',
      'Your second calling is how you serve Him in the world: your work, your home, your church, your gifts. Paul told each believer to walk faithfully in the life the Lord had called them to, and to work "heartily, as to the Lord."',
      'So you don\'t have to wait for a perfect job to live your calling. You can begin where you are.',
    ],
    read: ['1 Corinthians 1:9', '1 Corinthians 7:17', 'Colossians 3:23-24'],
    prompts: [
      { id: 'ca_now', q: 'Where are you right now? (work, study, home, church, community)' },
      { id: 'ca_lord', q: 'How could you do that "heartily, as to the Lord" this week?' },
    ] },
  { id: 'map', stage: 'calling', title: 'Your Purpose Map', min: 15, kind: 'ikigai',
    teach: [
      'Ikigai is a Japanese idea for "a reason for being." It asks four simple questions. We borrow the questions, not the philosophy: God is at the centre of your map.',
      'Every good gift comes from Him (James 1:17). The needs around you are people He loves. And He is the one who provides (Philippians 4:19).',
      'Fill in the four circles. Where they overlap, you\'ll often find your calling.',
    ],
    read: ['James 1:17', 'Ephesians 2:10', 'Philippians 4:19'],
    prompts: [
      { id: 'ca_statement', q: 'Your calling in one sentence.', hint: 'e.g. "I am called to use my gift of teaching to help young men become healthy, faithful followers of Jesus."', bp: 'calling' },
    ] },

  // ---------- 5. Assignment ----------
  { id: 'hand', stage: 'assignment', title: 'What is in your hand?', min: 10,
    teach: [
      'When Moses felt unqualified, God asked, "What is that in your hand?" It was an ordinary shepherd\'s staff, and God used it.',
      'Esther was placed in the palace "for such a time as this." Your assignment is the work God has for you in this season, with these people, in this place.',
      'Your calling may last a lifetime. Your assignment can change from season to season.',
    ],
    read: ['Exodus 4:1-5', 'Esther 4:14', 'Acts 17:26-27'],
    prompts: [
      { id: 'as_hand', q: 'What is already in your hand? Skills, time, resources, experiences.' },
      { id: 'as_people', q: 'Who has God placed in front of you in this season?' },
      { id: 'as_place', q: 'Where has He placed you? Your home, work, church and town.' },
      { id: 'as_statement', q: 'Finish this: "In this season, God has given me the assignment to…"', bp: 'assignment' },
    ] },
  { id: 'cost', stage: 'assignment', title: 'Count the cost and say yes', min: 8,
    teach: [
      'Jesus said that anyone building a tower first sits down and counts the cost. Saying yes to your assignment means saying no to some other things.',
      'You don\'t carry it alone. Trust the Lord with all your heart, and He shall direct your paths.',
    ],
    read: ['Luke 14:28-30', 'Proverbs 3:5-6', 'Ecclesiastes 4:9-10'],
    prompts: [
      { id: 'co_no', q: 'What will you need to stop or say no to?' },
      { id: 'co_fear', q: 'What fear might hold you back? What does God say about it?' },
      { id: 'co_with', q: 'Who will walk with you and keep you accountable?', bp: 'support' },
    ] },

  // ---------- 6. Goals ----------
  { id: 'setgoals', stage: 'goals', title: 'Simple goals for each pillar', min: 15, kind: 'goals',
    teach: [
      'Goals turn your vision into steps. Make them simple: clear (you know what it means), countable (you can tell when it\'s done), doable (in your current season), and dated.',
      'Plan, and hold your plans humbly. "A man’s heart plans his course, but the LORD determines his steps."',
      'Set one goal for each pillar, each with a first step. You can change them any time.',
    ],
    read: ['Proverbs 16:3', 'Proverbs 16:9', 'Philippians 3:13-14'],
    prompts: [] },

  // ---------- 7. Move forward ----------
  { id: 'steps', stage: 'forward', title: 'Small steps, every week', min: 6, kind: 'steps',
    teach: [
      'Big callings are lived in small steps. "Who has despised the day of small things?" Whoever is faithful in little is faithful in much.',
      'Each week, choose one step that moves you toward your assignment or a goal. Write it down, then do it.',
      'When you slip, return; don\'t restart. His mercies are new every morning.',
    ],
    read: ['Zechariah 4:10', 'Luke 16:10', 'Lamentations 3:22-23'],
    prompts: [] },
  { id: 'rest', stage: 'forward', title: 'Rest, review and keep going', min: 7,
    teach: [
      'God built rest into creation. A weekly Sabbath is a gift: stop, rest, worship, and remember you are not the Saviour.',
      'Once a week, look back with your coach or on your own: where did you see God, what went well, where did you return, and what\'s next? Samuel set up a stone and called it Ebenezer: "Thus far the LORD has helped us."',
      'Use the Weekly Review on the Home screen. Share your Blueprint with your coach.',
    ],
    read: ['Exodus 20:8-11', 'Mark 6:31', '1 Samuel 7:12'],
    prompts: [
      { id: 'fw_day', q: 'Which day will you rest and review each week?' },
      { id: 'fw_ebenezer', q: 'Looking back over this journey, where has the Lord helped you?' },
    ] },
];

// The Blueprint gathers the key lines from each stage.
export const BLUEPRINT = [
  ['identity', 'Who I am in Christ'],
  ['values', 'What matters most'],
  ['gifts', 'My gifts'],
  ['burden', 'What stirs me to act'],
  ['story', 'How God can use my story'],
  ['vision', 'My vision'],
  ['mission', 'My mission'],
  ['calling', 'My calling'],
  ['assignment', 'My assignment for this season'],
  ['support', 'Who walks with me'],
];

export const IKIGAI = [
  { id: 'love', name: 'What you love', hint: 'What brings you joy and life? What would you do even if no one paid you?', color: '#e08a9c' },
  { id: 'gifts', name: 'What you\'re gifted at', hint: 'Skills, talents and spiritual gifts. What do others see in you?', color: '#FFFFFF' },
  { id: 'need', name: 'What the world needs', hint: 'Which needs, people or problems burden your heart?', color: '#7db4e0' },
  { id: 'provide', name: 'What can sustain you', hint: 'Work, study or service that can provide for you and those you care for.', color: '#9ccf9f' },
];
// Where two circles meet.
export const OVERLAPS = [
  ['love', 'gifts', 'Passion', 'What you love and are good at'],
  ['love', 'need', 'Mission', 'What you love that meets a need'],
  ['gifts', 'provide', 'Profession', 'What you\'re good at that can provide'],
  ['need', 'provide', 'Vocation', 'A need you can be sustained in meeting'],
];

export const moduleById = id => MODULES.find(m => m.id === id);
export const modulesOf = stage => MODULES.filter(m => m.stage === stage);
