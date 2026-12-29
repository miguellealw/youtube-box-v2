CREATE TABLE "watchProgress" (
	"userId" text NOT NULL,
	"videoId" text NOT NULL,
	"title" text NOT NULL,
	"thumbnail" text NOT NULL,
	"channelId" text NOT NULL,
	"channelName" text NOT NULL,
	"publishedAt" text NOT NULL,
	"positionSeconds" integer NOT NULL,
	"durationSeconds" integer NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "watchProgress_userId_videoId_pk" PRIMARY KEY("userId","videoId")
);
--> statement-breakpoint
ALTER TABLE "category" ADD COLUMN "pinnedPosition" integer;--> statement-breakpoint
ALTER TABLE "watchProgress" ADD CONSTRAINT "watchProgress_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;