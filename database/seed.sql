-- Demo data for the public Camagru deployment.
--
-- Run after init.sql, in the same schema. Stops without changing anything if
-- the users table already has rows, so it can never overwrite real data.
--
-- The photos are the files committed in backend/uploads/seed. The five demo
-- accounts and their password must match frontend/public/js/landing.js.

BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM users) THEN
        RAISE EXCEPTION 'users is not empty: refusing to seed over existing data';
    END IF;
END $$;

SELECT setseed(0.42);

-- Published demo accounts (password: Demo1234)
INSERT INTO users (username, email, password, verified, email_notifications, created_at)
SELECT name, name || '@example.com', '$2y$10$rNpEUn0vVv.VQxm8raHAuOEwitDcXBEye.JLrNl9G2UbB9jaWDpMa', TRUE, FALSE,
       LOCALTIMESTAMP - INTERVAL '150 days'
FROM (VALUES
    ('demo_maya'), ('demo_liam'), ('demo_aria'), ('demo_noah'), ('demo_zoe')
) AS v(name);

-- Community accounts. '!' is not a valid hash, so nobody can sign in as them.
-- Notifications stay off: these addresses do not exist.
INSERT INTO users (username, email, password, verified, email_notifications, created_at)
SELECT name, name || '@example.com', '!', TRUE, FALSE,
       LOCALTIMESTAMP - INTERVAL '130 days' - random() * INTERVAL '20 days'
FROM (VALUES
    ('julia_shots'), ('the_ivy'), ('elias_pics'), ('the_rayan'), ('adam_photo'),
    ('salma_1999'), ('the_omar'), ('karim83'), ('the_ines'), ('elias_2000'),
    ('sam.frames'), ('rayan48'), ('the_mila'), ('anna_2005'), ('chloe83'),
    ('elena_cam'), ('nathan_lens'), ('ilyas46'), ('lucas_1993'), ('hugo_1997'),
    ('diego_2004'), ('theo_1998'), ('elena.photo'), ('karim_1994'), ('ivy.cam'),
    ('ruby_2002'), ('diego_daily'), ('nora_snaps'), ('the_marco'), ('omar_click'),
    ('elias29'), ('luna_1993'), ('oscar.studio'), ('the_lucas'), ('lucas92'),
    ('the_max'), ('the_nora'), ('leo_1998'), ('lina54'), ('pablo_1997'),
    ('nora_1990'), ('elena_1996'), ('karim_2002'), ('diego_snaps'), ('luna_studio'),
    ('emma.click'), ('the_elias'), ('rayan.frames'), ('the_hugo'), ('sofia_1990'),
    ('karim.pics'), ('ella81'), ('hugo_photo'), ('ruby_1992'), ('julia87'),
    ('lina_1994'), ('adam.studio'), ('felix_snaps'), ('omar_1994'), ('salma.daily'),
    ('yasmine_2000'), ('nora_frames'), ('marco_1990'), ('marco_click'), ('salma_snaps'),
    ('karim_1998'), ('omar83'), ('nathan_1995'), ('lea91'), ('nathan_cam'),
    ('oscar80'), ('alex_shots'), ('yasmine33'), ('the_ilyas'), ('karim_lens'),
    ('the_emma'), ('ella_2003'), ('ivy.click'), ('marco_photo'), ('sofia_1998'),
    ('the_yasmine'), ('sara_cam'), ('oscar_shots'), ('lina.frames'), ('chloe_lens'),
    ('nora10'), ('nathan_1991'), ('lucas_lens'), ('sam94'), ('leo_shots'),
    ('the_ruby'), ('salma15'), ('ines_daily'), ('ivy_1990'), ('lea_1992')
) AS v(name);

-- Photos: the first 25 go to the demo accounts, the rest to random users
INSERT INTO images (user_id, image_url, created_at)
SELECT CASE WHEN n <= 25
            THEN demo.ids[1 + (n - 1) % 5]
            ELSE everyone.ids[1 + floor(random() * cardinality(everyone.ids))::int]
       END,
       '/uploads/seed/' || file,
       LOCALTIMESTAMP - INTERVAL '1 hour' - random() * INTERVAL '120 days'
FROM (SELECT file, row_number() OVER (ORDER BY file) AS n FROM (VALUES
    ('00375bfca800e5db487e9262ea38246c.jpg'), ('004b76d828028a43cfe94c11b3626727.jpg'), ('009c93d95f37fa72d4ff69bd44f4c7d5.jpg'),
    ('013d814bc6143086a9c308e2b306bdd9.jpg'), ('01b51115dbdba3ff5b9ffb34404a96a1.jpg'), ('026fd70dcc6ab69dd154458c3ead0b62.jpg'),
    ('02c7bbfe538fdda6cebed50c229e71a0.jpg'), ('03a85439486945a25561ea85c5c5202c.jpg'), ('03e5d9ea31b1498370378c14172a75c6.jpg'),
    ('04d5f01759a1480463974a6ec210efbf.jpg'), ('0502e45c28e3767c5a84554058a0c85f.jpg'), ('0848faf54420e91c8934b99df9ad1e30.jpg'),
    ('0b85c95e6e49894b7857533ac81236f7.jpg'), ('0cf07418f43bb122e483b1b6e1519651.jpg'), ('0d7cf3035515520d99a9a46b31ee7806.jpg'),
    ('0fd09945357cb763c75b265ec64b09a5.jpg'), ('1537abf9bbe5dd12991b30987677b54f.jpg'), ('16be52e7440d65cf98796d3e1b497930.jpg'),
    ('17e2671cee1a696a68db56ea1066e5ef.jpg'), ('199ed54a350f6008f8f4d02de69839db.jpg'), ('1ab86b1648e6a0a0eab30c2d9fb6f261.jpg'),
    ('1b2cfe14a7b8198bfec311cd70b876ed.jpg'), ('1bfd6b95b9222b1caad24d5ec7097caa.jpg'), ('1c3a34cb17b67706208d8905bc19c321.jpg'),
    ('1dcb415f2761b2144bb6fe9356bac734.jpg'), ('222d5b8c4d207d028c370292520dfe57.jpg'), ('22b6460dc2b2d3a59bc28ed414fc0e24.jpg'),
    ('24db7aba5a48387bd675813b487247d0.jpg'), ('26586ac851059146d9fe75a320951d93.jpg'), ('266d8b51bbe4590787bd2e02759e171a.jpg'),
    ('2710616d9f6853c321d3e487a17c6cea.jpg'), ('279310c9f0df9a0769782133ed35a792.jpg'), ('27bd3293251c64c7782d250f491e8fa4.jpg'),
    ('29a8dc32f088c449778d05bed8be174d.jpg'), ('2a570652f21192fd6841ddbf0e51d915.jpg'), ('2af93c027dfd48abfff56890480071e1.jpg'),
    ('2c1e5da619a04f76ffaa695fa139526a.jpg'), ('2c9e006164f7ce579036234fa37b2f17.jpg'), ('2e790877dc0f6927a8dbee5735a8ff29.jpg'),
    ('30572aceb92dba7cbe386e0d20c8083b.jpg'), ('31697cf8aa3b4f4331122b08a462f255.jpg'), ('3281a9f1bc9743d6228f7ada876daeb0.jpg'),
    ('32852862ef4185e4853af65e464f5b6a.jpg'), ('3354cfba34f05cc30d4095ceb435bb99.jpg'), ('336901e5e0d05a9ea595a38c9595c618.jpg'),
    ('33a41b741e869e281b728fc7de67e61f.jpg'), ('34114540e47672c2bcc8e8f47efa5622.jpg'), ('34c8c8d298de51a1ac8f9ba10030a445.jpg'),
    ('34dbf14b449e46fc5cfb2a36caa6e7f7.jpg'), ('34f8ea1d628c8358d1d9676fd00376f9.jpg'), ('35e04a3b99bf51df6ba9ffbf65a6db73.jpg'),
    ('361c0a5fd2dd58efb50775d233ec2b42.jpg'), ('366b741ed8490ab1aaa03ff0500185db.jpg'), ('370951f4cfed82c699cd9cfe169924cc.jpg'),
    ('376c6eb46c1e474c1ec0b59624070f0e.jpg'), ('37e4453998d287a746fa94aba903ce98.jpg'), ('3a5e320bf6cf9d0733ec6d7c0e531005.jpg'),
    ('3a9918702e2eb7c1681184434d041565.jpg'), ('3b47f105e8f3059552d323970f7e329f.jpg'), ('3bfde2ebd4651fcca0f34ca062fa06c3.jpg'),
    ('3d4cb754df772fa8c12badafc61d3734.jpg'), ('406f038ceef8b021a2a9004821899041.jpg'), ('429684470a7010178ac3746a4c1d34af.jpg'),
    ('44c23a478ddc4257988ea5d871a80b89.jpg'), ('44c5ecae67362e8c41d4e8535231bea6.jpg'), ('44f4fb17ac7724145e6a945e27b8cc18.jpg'),
    ('46f78829861a15b5bbb76163d32153e3.jpg'), ('47f4ee4e62b17a75c9cafac3eea5f49a.jpg'), ('489e8aa11283272f9214ac68b22b5d14.jpg'),
    ('4906e3af43cb1f2aed4c523c1e0e4b6c.jpg'), ('4ae09204d9b2f07cdc9b4ed87ccb0b10.jpg'), ('4ba08eba4f679c32b029d4e49560db43.jpg'),
    ('4cae7095e1ac4698de62369f477cb916.jpg'), ('4d7103cb8a0c9ee0fb725f0ef6b71858.jpg'), ('4ea59fb1fbedad17a2a331d482d32393.jpg'),
    ('506f57f847366c970e045db7e748efc8.jpg'), ('52d0cae3b32de667a913fb877d960235.jpg'), ('5326955173b38988a14cfb8de257776d.jpg'),
    ('538d88af6fae52945b594149795bead2.jpg'), ('5745222c7f3d55b42cd2853edbd778ce.jpg'), ('5b48fafe2b194e1dd01639c5bbe3712c.jpg'),
    ('5b725f49729dd1dbf9c9cf3bc5671d49.jpg'), ('5bbb3efdae27281a3776328b5ebbf528.jpg'), ('5c8fd108330e8f55b5d1a6567bbd56f4.jpg'),
    ('5edc205c2fb6a18d9c287eee379a1fa0.jpg'), ('5f832331f3c18878a33580335ec50b5f.jpg'), ('60c35ca45c94e2cea4e56d426733d2fe.jpg'),
    ('61089539a7ef02766bd753fa1df4a6bf.jpg'), ('62764a00cb55c06c0574edddb6ab3c03.jpg'), ('63e3709f527bd26847ea8774fbccacac.jpg'),
    ('64856d48bb3ed50e8cbf2649cd6c5bca.jpg'), ('661fad740b967bafee6a3c7c6b27394f.jpg'), ('662844ce62e2132de9ed05a73791aef5.jpg'),
    ('689d85f3b172276f05d46081efeccd2e.jpg'), ('68c045601f26c11ca3577273818ec11c.jpg'), ('69b9f0b434647947c23e4a14a8007348.jpg'),
    ('6b6f8f4d9158289ac6976e3715112f6b.jpg'), ('6ec2264db0878f632f6c7fd5e30b66f2.jpg'), ('6f9cdcb903eebeb14a983c1ff9d0bb30.jpg'),
    ('712182f146bd57333f7f18a3688aac07.jpg'), ('714f12c5081172e8821d487ca2621a54.jpg'), ('735a98907576fa6b419508bf8807eb0d.jpg'),
    ('7449111a59d78040bb88fa1e72ce9708.jpg'), ('750e4c7d0fb2e39e1c2231e352c8ba35.jpg'), ('777a2f4d37995a32dcaf51be792747f8.jpg'),
    ('7924cda26fdf46c2e7e754bd9e990327.jpg'), ('794f816628d61efdac5bf59479550a0c.jpg'), ('79f39e7c46fc65100c4f105f0efe241e.jpg'),
    ('7a5ccd53bf1171b7647fbf9ca26bd2a3.jpg'), ('7aec721b3292284de4b0ded6682ac247.jpg'), ('7c07d6c5dfafaee374dc9aba504eb428.jpg'),
    ('7d51115ef5d65d9a852e7f7ed16dd6c4.jpg'), ('7e41853d99be8b1c94f38db95d43bbe1.jpg'), ('7f201210a668585c4f77252361baae14.jpg'),
    ('827c75f9dc82e3b521a3922dde842001.jpg'), ('835f91f012084e7bb932ea5a9e817d45.jpg'), ('8457d895eb1706d26f955d5cc3d9581e.jpg'),
    ('84a890d6caec52363f60fd77fb27eda6.jpg'), ('85d48cfc2ede5b0804c99b7242e261e3.jpg'), ('8669750d80cc2b53938f41f51583cc44.jpg'),
    ('87d16076023669605f08b57b440f95c5.jpg'), ('88259e66413559d835ca479d35dada7d.jpg'), ('89aea3621898f6a728576c62140f6eee.jpg'),
    ('89d66872706e66dd6d5f5565478de4d2.jpg'), ('89f0e297e344dda603d2d44b1c0c3442.jpg'), ('8c859b45f859550040e43d38b55a8ad0.jpg'),
    ('8fa01c87f629b02886ecadbcab02f39a.jpg'), ('915c89a85f5f476d23dbf024e1630a0b.jpg'), ('91c939ed8a7a0b81bba35e3c7475a173.jpg'),
    ('923c0b38b84a5f9b2a792c18a3af5bbb.jpg'), ('933de41f2fe5798de7752b903c47be1b.jpg'), ('934975faeb20873875d1cbf7f3bf5019.jpg'),
    ('9374a9a806ec3f8e02e45f1b6c36829e.jpg'), ('940dffded947198d29d20ab9cadf0bc5.jpg'), ('94a9ff6c0d115974ff64df20b3385eba.jpg'),
    ('94d3944f8bcc062b5d3fa06df6fa86af.jpg'), ('956b8a7a2a0a70ed62f0907ab6105864.jpg'), ('970286afdfc57c1eda5fec8ca38d730f.jpg'),
    ('990ef1836adbb63113da208b8b6c8404.jpg'), ('992c5cc38261a726997e2592b30de36a.jpg'), ('992f3d608dfa97634abdc71de8dfd67c.jpg'),
    ('99673e4cdecab4449ff5cbb854f72b42.jpg'), ('99ffe21f9274a35ffaad7f8bd79eb1c1.jpg'), ('9a2cbafc6cadeea4b7b560f06e80b040.jpg'),
    ('9be0b699c7f8da5c4b2878a1bad4e6e0.jpg'), ('9c53fc17fb64bb6a33b5ea56abe245ea.jpg'), ('9d589d40a6df9d3f23a59886d0ad5e4e.jpg'),
    ('9dfd9095bee724abdac1b2d16231d9cb.jpg'), ('a2320508cbd36f9bcf5e299b60e9cbbc.jpg'), ('a274211f6f692faa31fda02aca41f732.jpg'),
    ('a311a075e71dd0c500c043d7c703cc6b.jpg'), ('a9c6765ec930f1d1ed840e66cb08c722.jpg'), ('a9e4cf396e0a3e4558a3b2461d62c7b0.jpg'),
    ('ac99f038abd67f54486396e24bffc088.jpg'), ('acd2be52285cf5e4b23a8cd3ddb5280a.jpg'), ('adf9e34803a9f8b22b42d1fe13833a5f.jpg'),
    ('ae4dc6ab207fe658175d9fed463a89d7.jpg'), ('aee2f2bc6d0706390c93670147245308.jpg'), ('af6a103f7089604275322847cb95ddd8.jpg'),
    ('b00f656a1454caddb60ac0dffa976e7f.jpg'), ('b06ede47c0c4bb0a48072e9434e84856.jpg'), ('b1be7062026ca1820d34d25a57d48978.jpg'),
    ('b36c97d55fa1c413d3a50c3cf6a2e8e6.jpg'), ('b3f4c14382fc3222ab8b7e50d4df0432.jpg'), ('b43c62118904decd7ac070b0cbbf03e1.jpg'),
    ('b494d56d8df481f289788f7be8df7c62.jpg'), ('b4c46a9a2b369d43bd90ac3e52c13019.jpg'), ('b737865a7e5c2678423f5398d2ced7d7.jpg'),
    ('b7bad68eb15eb8dc64d7f51fc49819f5.jpg'), ('ba83dccda3f63585e1f3dfbd32114073.jpg'), ('bb11443dc10283317d792c6ec45c4407.jpg'),
    ('bbbdc5188584c3e5eb8452cc7442af27.jpg'), ('bc14c5c5cef28da854ee4c0c2b161509.jpg'), ('bc2c90e306317aedc9b1a48868abf12c.jpg'),
    ('beb359b36dc6516a71e360e62c843e5e.jpg'), ('c02d1344bee16b3e831f90a4b8e21b06.jpg'), ('c0ff5907983f8986573494e3ecb329cd.jpg'),
    ('c2505429cbbdba5f457d2db8b3b375bd.jpg'), ('c3eafa10305537bc9c8bfa43302e927d.jpg'), ('c3f363438e78bd2908faa6153b0a14e0.jpg'),
    ('c4bd0db9da72b924f9f38a4b4884c843.jpg'), ('c66393b7e89c3b284a7fae09b1704d55.jpg'), ('c67654c72b9a5fa823f2c9f99c90fa50.jpg'),
    ('c689fbf8dd29d52e1f40f709e08ca35c.jpg'), ('c6f6ec67427b3f34557a1d4872822080.jpg'), ('c720da8fa67d5f34b819e14bf5d7ab01.jpg'),
    ('c86cd6af00527e4f0d71191b21d81d79.jpg'), ('c894168cb6475e5e0363b64cc714d24d.jpg'), ('ca06a8e8ead891318d0a76713421b2e7.jpg'),
    ('ca180a3c1901ed132d36eea2dc5e4317.jpg'), ('ca46a91d9903015fa5ce5599ad0b5c6d.jpg'), ('cbbd3de706ccb6a144aebb0cb72336f4.jpg'),
    ('cc39955f366de16b7e03861233e8c93c.jpg'), ('ccd1f6c0fdde1022ba5930b4a864b4e2.jpg'), ('cd086276f487e355b0dca21688c7add7.jpg'),
    ('cfecaa8bd51eee873d4ed72594417622.jpg'), ('d04d982af1a9b2be23287698519221e0.jpg'), ('d2cbee0c1395b2492c7d1615b9d64a58.jpg'),
    ('d52caeb93e4e7c78013ec258776eb077.jpg'), ('d5c952ef9c1ac80adb32661983782f3b.jpg'), ('d5dfeb1839d2a7a7a017dbb0b2e720b6.jpg'),
    ('d6861d41a7f31f4d7d7f1726b968f194.jpg'), ('d77daaea03bd6a673827d3260f6eefc1.jpg'), ('d93c90c3160c09696f7a966242aa562a.jpg'),
    ('d99dd31512e483e79580294de46c9ebe.jpg'), ('db96587f0f3db3c3ea58d83376127336.jpg'), ('dc97ca14515218009fecfbbefd94e210.jpg'),
    ('dc9b30a4e1fc7070897eaf50e79e04dc.jpg'), ('dd4ca6433324fdd3bf9f91ca39d8eb3c.jpg'), ('ddba78ef0f213e456e814958d9dcd1e2.jpg'),
    ('de1973ecbcc76c0f15f12202eafa8103.jpg'), ('de9788ab0359e22cf0e20b1c3bd09326.jpg'), ('e02df79086808f6d269093ceb3a4e55a.jpg'),
    ('e2eb8eb778e2d41e4999065cf9d724b0.jpg'), ('e2ec514f29ea6086a2336b64a57b026b.jpg'), ('e7ed6d127da000b425830e3d2aeffe84.jpg'),
    ('e85f3a298b9237a0373c6751aeaab21f.jpg'), ('e8d5f5ad3bd0182a5f27dd255069182c.jpg'), ('e9e4ff04d5e5385e86e7a3f9c0b2b572.jpg'),
    ('ebac5fefecd81066ac883cd8f54c3fc2.jpg'), ('ebcb229072ba4cafae7ff0624c0cabcb.jpg'), ('ebf9633ce2319382639803076cf2077f.jpg'),
    ('ed7e903e9fca73a5ac9a1ba000fb1bd9.jpg'), ('ed9acc2014e88f7e82b8d9f30e66aadc.jpg'), ('ee95dafce96614000767fcdb8e1cb8b7.jpg'),
    ('eed0ceba07c8859807bb4420d3e35262.jpg'), ('f00f0675a8e8567d9614fe25a7967589.jpg'), ('f01b3e1adea10838224472c315f12a4f.jpg'),
    ('f0db80757aa906555d718e7deb20fcb9.jpg'), ('f0fc5d6331573fda0c404f66f94215e2.jpg'), ('f16ae80c578a025cada56c6056dbcf38.jpg'),
    ('f3dbf9aa15db3d3948ea25e595efa251.jpg'), ('f4ad8cd1c0f68930681c04a0d53836ed.jpg'), ('f5447d5322926990356f57b73236bfbc.jpg'),
    ('f7a90f0c5b049fd9d8e3198e5e09d100.jpg'), ('f80d83d517f8b569e36611a47cfe02a0.jpg'), ('f8892d94f7b13b3b752fbdf7848806b5.jpg'),
    ('f8fbcd1cad730c2e6ce1314d2c05d332.jpg'), ('f90ee812ccf2e207f7e63e3c821374be.jpg'), ('f93501ae810beea49e7611c8d3f463b6.jpg'),
    ('fa6ca10a103be8316805e977b33320b4.jpg'), ('fd127a405012190cfcbf332633b07b7a.jpg'), ('fda75ab96ce49cc963d29d3a81b260d0.jpg')
) AS f(file)) AS photos
CROSS JOIN (SELECT array_agg(id ORDER BY id) AS ids FROM users WHERE username LIKE 'demo\_%') AS demo
CROSS JOIN (SELECT array_agg(id ORDER BY id) AS ids FROM users) AS everyone;

-- Likes: each photo gets its own popularity, from 0 to about 25% of users.
-- Hashing the pair, not random(): Postgres may evaluate random() once per photo.
INSERT INTO likes (user_id, image_id, created_at)
SELECT u.id, i.id, i.created_at + random() * (LOCALTIMESTAMP - i.created_at)
FROM images i
CROSS JOIN users u
WHERE u.id <> i.user_id
  AND ('x' || substr(md5(u.username || i.image_url), 1, 4))::bit(16)::int / 65536.0
      < ('x' || substr(md5(i.image_url), 1, 2))::bit(8)::int / 255.0 * 0.25;

-- Comments: 0 to 5 per photo, never the same text twice on one photo
INSERT INTO comments (user_id, image_id, content, created_at)
SELECT everyone.ids[1 + floor(random() * cardinality(everyone.ids))::int],
       i.id,
       texts.list[1 + (('x' || substr(md5(i.image_url), 5, 4))::bit(16)::int + k * 7) % cardinality(texts.list)],
       i.created_at + random() * (LOCALTIMESTAMP - i.created_at)
FROM images i
CROSS JOIN LATERAL generate_series(1, ('x' || substr(md5(i.image_url), 3, 2))::bit(8)::int % 6) AS k
CROSS JOIN (SELECT array_agg(id ORDER BY id) AS ids FROM users) AS everyone
CROSS JOIN (SELECT ARRAY[
        'Love this one!',
        'The sticker choice is perfect',
        'Haha this made my day',
        'So good!',
        'How did you line that up so well?',
        'This is my favourite so far',
        'Great shot',
        'The colors are amazing',
        'Okay I need to try this sticker',
        'Absolute classic',
        'That expression though',
        '10/10',
        'Looks like a movie poster',
        'I can''t stop laughing',
        'Clean composition',
        'Where was this taken?',
        'You nailed it',
        'This deserves more likes',
        'Best photo on the page',
        'Really nice light here',
        'The timing is perfect',
        'Iconic',
        'Wow, beautiful',
        'Doing this for my next profile picture',
        'Simple and effective',
        'Such a vibe',
        'This one is underrated',
        'Teach me your ways',
        'Instant like',
        'Made me smile',
        'Very creative',
        'The overlay fits so well',
        'More like this please',
        'Stunning',
        'I tried the same one, yours is better',
        'Love the energy',
        'This is art',
        'Framing is spot on',
        'Saving this for inspiration',
        'Never gets old'
    ] AS list) AS texts;

COMMIT;
