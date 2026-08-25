// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_organic_sleepwalker.sql';
import m0001 from './0001_chunky_leopardon.sql';
import m0002 from './0002_add_detail_scope.sql';
import m0003 from './0003_drop_checklist_done.sql';
import m0004 from './0004_groups.sql';
import m0005 from './0005_profile_colour.sql';
import m0006 from './0006_local_state.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003,
m0004,
m0005,
m0006
    }
  }
  