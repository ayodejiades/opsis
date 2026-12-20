# Model check

Three fixed prompts through the real phrase step (facts in, reply out, numbers verified). Run on 20 Dec 2026. "template" means the model failed, was rate limited, or its reply was rejected (a number not in the facts, or a required fact or unmapped station left out), so the hand-written answer was used. Yoruba is run here with the model enabled for evidence; in the app Yoruba uses the hand-written templates because of what this file shows.

## google/gemma-4-26b-a4b-it

**Pidgin, wheelchair user, Ojota gap** (1363 ms, via model)

> Wetin be fare from Mile 12 to Ojota?

    Opsis no know if any footbridge get ramp. For Mile 12, the nearest mapped footbridge dey 666 metres away for straight line. A road crossing dey 25 metres from Mile 12. Ojota no get mapped stop for my data, so I no know how to cross road there. LAMATA never publish fare for Mile 12 to Ojota, so I no know am.

**Yoruba, no particular need** (1070 ms, via template, reply rejected by number check)

> Owó ọkọ̀ láti Ikorodu sí Maryland?

    Owó ọkọ̀ láti Ikorodu sí Maryland jẹ́ ₦570. Tí o bá ń lọ tí o sì ń padà ní ọjọ́ iṣẹ́ kọ̀ọ̀kan fún oṣù kan, ó jẹ́ 36 ninu ọgọ́rùn-ún owó oṣù tó kéré jù.
    Ṣọ́ra ní Ikorodu. Afárá ẹlẹ́sẹ̀ tó súnmọ́ jù lórí àwòrán jìnnà tó 811 mítà. Ṣọ́ra ní Maryland. Afárá ẹlẹ́sẹ̀ tó súnmọ́ jù lórí àwòrán jìnnà tó 878 mítà. Ibi ìkọjá òpópónà kan wà tó tó 300 mítà sí Maryland lórí àwòrán.
    Mi ò mọ̀ bóyá afárá ẹlẹ́sẹ̀ kankan níbí ní ojú ọ̀nà tó rọ̀. Ìjìnnà náà jẹ́ ní ìlà títọ́, kì í ṣe ọ̀nà tí wàá rìn.

**Yoruba, blind rider, listed fare** (1918 ms, via model)

> Mo fẹ́ lọ láti Ikorodu sí TBS

    Owó ọkọ̀ láti Ikorodu sí TBS jẹ́ ₦960.
    Ìrìnpadà ojoojúmọ́ fún oṣù kan jẹ́ ìdá 60 percent nínú owó oṣù tó kéré jùlọ.
    Ní Ikorodu, afárá ẹlẹ́sẹ̀ tó súnmọ́ jù jìnnà tó 811 mítà ní ìlà.
    Ní TBS, afárá ẹlẹ́sẹ̀ tó súnmọ́ jù jìnnà tó 659 mítà ní ìlà.
    Ibùdókọ̀ ìkọjá ojú ọ̀nà wà ní 75 mítà sí TBS.
    Òpsis kò mọ̀ bóyá afárá ẹlẹ́sẹ̀ kankan ní rẹ́mù.
