-- Fictional seed data. Every name and street address here is made up.
-- WARNING: this resets the table. Only run it on a dev/demo database.

truncate table public.patients;

insert into public.patients
  (first_name, middle_name, last_name, date_of_birth, status, street1, street2, city, state, zip)
values
  -- Inquiry
  ('Avery',    'June',     'Whitlock',   '2019-03-14', 'INQUIRY',    '418 Larkspur Ln',      null,        'Austin',        'TX', '78704'),
  ('Mateo',    null,       'Ferreira',   '2017-11-02', 'INQUIRY',    '77 Copperfield Ct',    null,        'Providence',    'RI', '02906'),
  ('Priya',    'Anand',    'Raman',      '2020-06-21', 'INQUIRY',    '1290 Briar Hollow Rd', 'Apt 4B',    'Raleigh',       'NC', '27605'),
  ('Theo',     null,       'Lindqvist',  '2018-01-30', 'INQUIRY',    '35 Juniper Way',       null,        'Boise',         'ID', '83702'),
  ('Nia',      'Simone',   'Okafor',     '2016-09-09', 'INQUIRY',    '902 Harbor View Dr',   'Unit 12',   'Tampa',         'FL', '33606'),

  -- Onboarding
  ('Lucas',    'Henry',    'Marchetti',  '2015-05-17', 'ONBOARDING', '61 Quarry Hill Rd',    null,        'Burlington',    'VT', '05401'),
  ('Hana',     null,       'Takeda',     '2019-12-05', 'ONBOARDING', '2207 Sycamore St',     null,        'Sacramento',    'CA', '95816'),
  ('Elijah',   'James',    'Brooks',     '2014-08-28', 'ONBOARDING', '510 Cedar Bluff Ave',  'Apt 2',     'Nashville',     'TN', '37205'),
  ('Sofia',    'Marisol',  'Delgado',    '2018-04-11', 'ONBOARDING', '14 Wren Hollow Ct',    null,        'Albuquerque',   'NM', '87110'),
  ('Owen',     null,       'Kowalczyk',  '2013-02-19', 'ONBOARDING', '833 Maple Terrace',    null,        'Milwaukee',     'WI', '53211-4410'),

  -- Active
  ('Isla',     'Rose',     'Pemberton',  '2016-07-03', 'ACTIVE',     '29 Foxglove Rd',       null,        'Portland',      'ME', '04101'),
  ('Kai',      null,       'Nakamura',   '2017-10-26', 'ACTIVE',     '4410 Pine Ridge Blvd', 'Suite 300', 'Denver',        'CO', '80211'),
  ('Zara',     'Amina',    'Haddad',     '2015-12-12', 'ACTIVE',     '188 Bellwether St',    null,        'Dearborn',      'MI', '48124'),
  ('Benjamin', 'Cole',     'Ashford',    '2012-03-08', 'ACTIVE',     '7 Tidewater Ln',       null,        'Charleston',    'SC', '29401'),
  ('Lila',     null,       'Moreau',     '2019-08-15', 'ACTIVE',     '2650 Orchard Grove Dr','Apt 19',    'Portland',      'OR', '97214'),
  ('Ethan',    'Malik',    'Johnson',    '2014-01-22', 'ACTIVE',     '903 Hawthorne Pl',     null,        'Columbus',      'OH', '43215'),
  ('Maya',     'Grace',    'Castellano', '2018-06-30', 'ACTIVE',     '56 Riverbend Rd',      null,        'Hoboken',       'NJ', '07030'),
  ('Noah',     null,       'Abernathy',  '2011-11-11', 'ACTIVE',     '3318 Prairie Wind Dr', null,        'Omaha',         'NE', '68114'),
  ('Aria',     'Mei',      'Chen',       '2020-02-29', 'ACTIVE',     '120 Lantern Sq',       'Apt 7C',    'Seattle',       'WA', '98109'),
  ('Gabriel',  'Luis',     'Santos',     '2016-04-04', 'ACTIVE',     '74 Magnolia Bend',     null,        'Phoenix',       'AZ', '85016'),

  -- Churned
  ('Freya',    null,       'Halvorsen',  '2013-09-18', 'CHURNED',    '415 Granite Peak Rd',  null,        'Duluth',        'MN', '55803'),
  ('Jonah',    'Reid',     'Whitaker',   '2015-03-27', 'CHURNED',    '62 Weatherby Ln',      null,        'Lexington',     'KY', '40502'),
  ('Amara',    null,       'Nwosu',      '2017-07-07', 'CHURNED',    '1844 Starling Ave',    'Apt 3A',    'Atlanta',       'GA', '30307'),
  ('Rowan',    'Elise',    'Gallagher',  '2014-10-14', 'CHURNED',    '9 Old Mill Rd',        null,        'Hartford',      'CT', '06105');
