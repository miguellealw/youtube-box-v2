CREATE TABLE "userSettings" (
	"userId" text PRIMARY KEY NOT NULL,
	"showArchived" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "userSettings" ENABLE ROW LEVEL SECURITY;
