// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_organic_sleepwalker.sql';
import m0001 from './0001_chunky_leopardon.sql';
import m0002 from './0002_add_detail_scope.sql';
import m0003 from './0003_drop_checklist_done.sql';
import m0004 from './0004_groups.sql';
import m0005 from './0005_profile_colour.sql';
import m0006 from './0006_local_state.sql';
import m0007 from './0007_priority_marks.sql';
import m0008 from './0008_habits.sql';
import m0009 from './0009_settings_extras.sql';
import m0010 from './0010_focus_sessions.sql';
import m0011 from './0011_shared_habits.sql';
import m0012 from './0012_assignee.sql';
import m0013 from './0013_team.sql';
import m0014 from './0014_rsvp_notes.sql';
import m0015 from './0015_habit_weekdays.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003,
m0004,
m0005,
m0006,
m0007,
m0008,
m0009,
m0010,
m0011,
m0012,
m0013,
m0014,
m0015
    }
  }
  