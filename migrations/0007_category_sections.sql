CREATE TABLE "categorySectionItem" (
	"categoryId" text PRIMARY KEY NOT NULL,
	"sectionId" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categorySection" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "categorySectionItem" ADD CONSTRAINT "categorySectionItem_categoryId_category_id_fk" FOREIGN KEY ("categoryId") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categorySectionItem" ADD CONSTRAINT "categorySectionItem_sectionId_categorySection_id_fk" FOREIGN KEY ("sectionId") REFERENCES "public"."categorySection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categorySection" ADD CONSTRAINT "categorySection_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categorySection" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "categorySectionItem" ENABLE ROW LEVEL SECURITY;
