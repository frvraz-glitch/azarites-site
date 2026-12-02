// Courses: sections of lessons. Bundled into the server; served only to buyers (/api/course).
// Lesson body is simple HTML (paragraphs, lists, an optional video embed URL).
export const COURSES = {
  'app-guide': {
    title: 'Start here: the Azarites app',
    sections: [
      {
        title: 'Your first week',
        lessons: [
          { id: 'welcome', title: 'What the app is for', minutes: 3, body: '<p>The Azarites app is a quiet place to walk with God across the whole of life, in the five RITES: Spirit, Soul, Soma, Social and Steward.</p><p>It is not a score to beat. You are loved before you log a thing. Start with one small step a day.</p><p><i>“Come to Me, all you who are weary and burdened, and I will give you rest.”</i> Matthew 11:28</p>' },
          { id: 'setup', title: 'Set up your profile', minutes: 3, body: '<p>Open the app at azarites.com/app. Add your first name and the one area of life that needs the most care right now. That is all the setup there is.</p><p>On iPhone, open it in Safari, tap Share, then Add to Home Screen. It opens like an app from then on.</p>' },
          { id: 'rites-30', title: 'How RITES 30 works', minutes: 4, body: '<p>Thirty days, one act a day, each block of seven a little heavier.</p><ul><li>Monday: Spirit (Faith)</li><li>Tuesday: Soul (Frame)</li><li>Wednesday: Soma (Fitness)</li><li>Thursday: Social (Family)</li><li>Friday: Steward (Field)</li><li>Saturday: look back</li><li>Sunday: rest</li></ul><p>Miss a day? Never miss twice. Pick it up the next morning.</p>' },
          { id: 'coach', title: 'Your coach and the prayer wall', minutes: 3, body: '<p>Message Coach Az from the Human coach tab. Your messages are seen by you and him only.</p><p>Share a prayer request on the wall, with or without your name, and pray for others when you see theirs. Carry each other’s burdens.</p>' },
        ],
      },
    ],
  },
};
export const lessonCount = c => (COURSES[c]?.sections || []).reduce((n, s) => n + s.lessons.length, 0);
