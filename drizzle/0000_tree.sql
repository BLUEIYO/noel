CREATE TABLE settings(id INTEGER PRIMARY KEY, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE cards(id TEXT PRIMARY KEY,yr INTEGER,slot INTEGER,author TEXT,created INTEGER,style INTEGER,mode INTEGER,secret TEXT,opens INTEGER,body TEXT,thumb TEXT, failures INTEGER DEFAULT 0, retry INTEGER DEFAULT 0, UNIQUE(yr,slot));
