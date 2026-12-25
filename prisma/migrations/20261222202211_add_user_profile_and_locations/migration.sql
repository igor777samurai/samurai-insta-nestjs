-- AlterTable
ALTER TABLE "users" ADD COLUMN     "cityId" INTEGER,
ADD COLUMN     "countryId" INTEGER;

-- CreateTable
CREATE TABLE "countries" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" VARCHAR(2) NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cities" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "countryId" INTEGER NOT NULL,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "countries_name_key" ON "countries"("name");

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE INDEX "cities_countryId_idx" ON "cities"("countryId");

-- CreateIndex
CREATE UNIQUE INDEX "cities_countryId_name_key" ON "cities"("countryId", "name");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "countries" ("name", "code") VALUES
                                             ('Belarus', 'BY'),
                                             ('Russia', 'RU'),
                                             ('Ukraine', 'UA'),
                                             ('Poland', 'PL'),
                                             ('Lithuania', 'LT'),
                                             ('Latvia', 'LV'),
                                             ('Georgia', 'GE'),
                                             ('Kazakhstan', 'KZ'),
                                             ('Armenia', 'AM'),
                                             ('Uzbekistan', 'UZ'),
                                             ('Germany', 'DE'),
                                             ('France', 'FR'),
                                             ('Italy', 'IT'),
                                             ('Spain', 'ES'),
                                             ('Portugal', 'PT'),
                                             ('United Kingdom', 'GB'),
                                             ('Netherlands', 'NL'),
                                             ('Czech Republic', 'CZ'),
                                             ('Austria', 'AT'),
                                             ('Switzerland', 'CH'),
                                             ('Turkey', 'TR'),
                                             ('United Arab Emirates', 'AE'),
                                             ('Israel', 'IL'),
                                             ('United States', 'US'),
                                             ('Canada', 'CA'),
                                             ('Australia', 'AU'),
                                             ('Japan', 'JP'),
                                             ('South Korea', 'KR'),
                                             ('China', 'CN'),
                                             ('India', 'IN')
    ON CONFLICT ("code") DO NOTHING;

INSERT INTO "cities" ("name", "countryId")
SELECT v.c_name, c.id
FROM (VALUES
          ('BY', 'Minsk'),
          ('BY', 'Gomel'),
          ('BY', 'Brest'),
          ('BY', 'Grodno'),
          ('BY', 'Vitebsk'),
          ('BY', 'Mogilev'),
          ('RU', 'Moscow'),
          ('RU', 'Saint Petersburg'),
          ('RU', 'Novosibirsk'),
          ('RU', 'Yekaterinburg'),
          ('RU', 'Kazan'),
          ('RU', 'Nizhny Novgorod'),
          ('RU', 'Samara'),
          ('RU', 'Krasnodar'),
          ('UA', 'Kyiv'),
          ('UA', 'Lviv'),
          ('UA', 'Odesa'),
          ('UA', 'Kharkiv'),
          ('UA', 'Dnipro'),
          ('PL', 'Warsaw'),
          ('PL', 'Krakow'),
          ('PL', 'Wroclaw'),
          ('PL', 'Gdansk'),
          ('PL', 'Poznan'),
          ('PL', 'Lodz'),
          ('LT', 'Vilnius'),
          ('LT', 'Kaunas'),
          ('LT', 'Klaipeda'),
          ('LV', 'Riga'),
          ('LV', 'Daugavpils'),
          ('LV', 'Liepaja'),
          ('GE', 'Tbilisi'),
          ('GE', 'Batumi'),
          ('GE', 'Kutaisi'),
          ('KZ', 'Almaty'),
          ('KZ', 'Astana'),
          ('KZ', 'Shymkent'),
          ('AM', 'Yerevan'),
          ('AM', 'Gyumri'),
          ('UZ', 'Tashkent'),
          ('UZ', 'Samarkand'),
          ('UZ', 'Bukhara'),
          ('DE', 'Berlin'),
          ('DE', 'Munich'),
          ('DE', 'Hamburg'),
          ('DE', 'Frankfurt'),
          ('DE', 'Cologne'),
          ('DE', 'Stuttgart'),
          ('FR', 'Paris'),
          ('FR', 'Lyon'),
          ('FR', 'Marseille'),
          ('FR', 'Nice'),
          ('FR', 'Toulouse'),
          ('IT', 'Rome'),
          ('IT', 'Milan'),
          ('IT', 'Florence'),
          ('IT', 'Venice'),
          ('IT', 'Naples'),
          ('ES', 'Madrid'),
          ('ES', 'Barcelona'),
          ('ES', 'Valencia'),
          ('ES', 'Seville'),
          ('ES', 'Malaga'),
          ('PT', 'Lisbon'),
          ('PT', 'Porto'),
          ('PT', 'Faro'),
          ('GB', 'London'),
          ('GB', 'Manchester'),
          ('GB', 'Birmingham'),
          ('GB', 'Edinburgh'),
          ('GB', 'Liverpool'),
          ('NL', 'Amsterdam'),
          ('NL', 'Rotterdam'),
          ('NL', 'The Hague'),
          ('NL', 'Utrecht'),
          ('CZ', 'Prague'),
          ('CZ', 'Brno'),
          ('CZ', 'Ostrava'),
          ('AT', 'Vienna'),
          ('AT', 'Salzburg'),
          ('AT', 'Graz'),
          ('CH', 'Zurich'),
          ('CH', 'Geneva'),
          ('CH', 'Basel'),
          ('CH', 'Bern'),
          ('TR', 'Istanbul'),
          ('TR', 'Ankara'),
          ('TR', 'Antalya'),
          ('TR', 'Izmir'),
          ('AE', 'Dubai'),
          ('AE', 'Abu Dhabi'),
          ('AE', 'Sharjah'),
          ('IL', 'Tel Aviv'),
          ('IL', 'Jerusalem'),
          ('IL', 'Haifa'),
          ('US', 'New York'),
          ('US', 'Los Angeles'),
          ('US', 'Chicago'),
          ('US', 'San Francisco'),
          ('US', 'Miami'),
          ('US', 'Seattle'),
          ('US', 'Austin'),
          ('US', 'Boston'),
          ('CA', 'Toronto'),
          ('CA', 'Vancouver'),
          ('CA', 'Montreal'),
          ('CA', 'Ottawa'),
          ('CA', 'Calgary'),
          ('AU', 'Sydney'),
          ('AU', 'Melbourne'),
          ('AU', 'Brisbane'),
          ('AU', 'Perth'),
          ('JP', 'Tokyo'),
          ('JP', 'Osaka'),
          ('JP', 'Kyoto'),
          ('JP', 'Yokohama'),
          ('KR', 'Seoul'),
          ('KR', 'Busan'),
          ('KR', 'Incheon'),
          ('CN', 'Beijing'),
          ('CN', 'Shanghai'),
          ('CN', 'Shenzhen'),
          ('CN', 'Guangzhou'),
          ('IN', 'Mumbai'),
          ('IN', 'Delhi'),
          ('IN', 'Bengaluru'),
          ('IN', 'Hyderabad')
     ) AS v(country_code, c_name)
         JOIN "countries" c ON c."code" = v.country_code
    ON CONFLICT ("countryId", "name") DO NOTHING;
