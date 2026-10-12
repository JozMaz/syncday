CREATE TABLE "invite_pushes" (
	"user_id" text NOT NULL,
	"group_id" text NOT NULL,
	"pushed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invite_pushes_user_id_group_id_pk" PRIMARY KEY("user_id","group_id")
);
--> statement-breakpoint
DROP INDEX "group_invites_email_idx";--> statement-breakpoint
ALTER TABLE "invite_pushes" ADD CONSTRAINT "invite_pushes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invite_pushes" ADD CONSTRAINT "invite_pushes_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "group_invites_sender_idx" ON "group_invites" USING btree ("invited_by","created_at");--> statement-breakpoint
CREATE INDEX "group_invites_email_idx" ON "group_invites" USING btree ("email","created_at");