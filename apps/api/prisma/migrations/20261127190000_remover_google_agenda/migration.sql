-- A Google Agenda passou a abrir a tela de novo evento já preenchida (decisão do dono de 27/11/2026).
-- O app não se conecta mais à conta Google: apaga os tokens guardados e os campos que não são mais usados.
ALTER TABLE "users" DROP COLUMN "googleCalendarToken",
DROP COLUMN "calendarAskedAt";

ALTER TABLE "tasks" DROP COLUMN "calendarEventId";
