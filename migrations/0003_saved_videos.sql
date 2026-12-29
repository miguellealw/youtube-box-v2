CREATE TABLE "savedVideo" (
	"userId" text NOT NULL,
	"videoId" text NOT NULL,
	"title" text NOT NULL,
	"thumbnail" text NOT NULL,
	"channelId" text NOT NULL,
	"channelName" text NOT NULL,
	"publishedAt" text NOT NULL,
	"durationSeconds" integer,
	"isShort" boolean DEFAULT false NOT NULL,
	"savedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "savedVideo_userId_videoId_pk" PRIMARY KEY("userId","videoId")
);
--> statement-breakpoint
ALTER TABLE "savedVideo" ADD CONSTRAINT "savedVideo_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;