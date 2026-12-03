# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-03, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | ; PK | Primary key for a player's recorded answer. The table stores at most one answer per player per question. |
| `player_id` | integer | no |  | ; FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_one_answer_per_question) | Player seat that submitted the answer. |
| `question_id` | integer | no |  | ; UNIQUE (uq_one_answer_per_question); FK REFERENCES questions(question_id) ON DELETE RESTRICT; FK FOREIGN KEY (question_id, choice_index) REFERENCES question_choices(question_id, choice_index) ON DELETE RESTRICT | Question answered. Together with choice_index, it identifies one of that question's choices. |
| `choice_index` | smallint | no |  | ; FK FOREIGN KEY (question_id, choice_index) REFERENCES question_choices(question_id, choice_index) ON DELETE RESTRICT | Zero-based index of the chosen option within the question. |
| `is_correct` | boolean | no |  |  | Whether the selected option matched the question's stored correct index. |
| `submitted_at` | timestamp with time zone | no | `now()` |  | Server timestamp for when the answer was received. |

### `beneficial_items`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `equipment_id` | integer | no |  | ; PK; FK REFERENCES equipment(equipment_id) ON DELETE CASCADE | Catalog item ID. This subtype stores items that grant a benefit to their owner. |
| `benefit_kind` | character varying(12) | no |  | ; CHECK (ck_beneficial_items_kind_valid) | Benefit category: coins, stealth, or a loot-box reward. |
| `amount` | integer | no |  | ; CHECK (ck_beneficial_items_amount_not_negative) | Nonnegative value associated with the benefit; its meaning depends on the category. |

### `buff_items`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `equipment_id` | integer | no |  | ; PK; FK REFERENCES equipment(equipment_id) ON DELETE CASCADE | Catalog item ID. This subtype stores temporary boost definitions. |
| `effect_type` | character varying(20) | no |  | ; CHECK (ck_buff_items_effect_type_valid) | Boost category. The current schema allows a coin multiplier. |
| `modifier` | numeric | no |  | ; CHECK (ck_buff_items_modifier_positive) | Numeric multiplier configured for the boost. |
| `duration_questions` | smallint | no |  | ; CHECK (ck_buff_items_duration_positive) | Number of questions for which the boost is configured to last. |

### `defense_items`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `equipment_id` | integer | no |  | ; PK; FK REFERENCES equipment(equipment_id) ON DELETE CASCADE | Catalog item ID. This subtype defines protective equipment. |
| `max_charges` | smallint | no | `1` | ; CHECK (ck_defense_items_max_charges_positive) | Maximum number of uses available for the defense item. |
| `blocks_kind` | character varying(12) | no |  | ; CHECK (ck_defense_items_blocks_kind_valid) | Sabotage category the defense is configured to block: pickpocket or any supported attack. |

### `equipment`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `equipment_id` | integer | no | auto number | ; PK | Unique ID for an item in the shared equipment catalog. |
| `name` | character varying(40) | no |  | ; UNIQUE (uq_equipment_name) | Display name of the equipment item. |
| `equipment_type` | character varying(12) | no |  | ; CHECK (ck_equipment_type_valid) | Catalog category that identifies the applicable equipment subtype. |
| `price` | integer | no |  | ; CHECK (ck_equipment_price_not_negative) | Purchase price of the equipment, in coins. |
| `sell_value` | integer | no |  | ; CHECK (ck_equipment_sell_value_not_negative) | Configured resale value of the equipment, in coins. |

### `inventory_items`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `item_id` | integer | no | auto number | ; PK | Unique ID for a held item. Each row places one equipment instance in a player's inventory. |
| `player_id` | integer | no |  | ; FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_inventory_one_item_per_slot) | Player seat that owns the inventory item. |
| `equipment_id` | integer | no |  | ; FK REFERENCES equipment(equipment_id) ON DELETE RESTRICT | Catalog entry from which this inventory item was created. |
| `slot_no` | smallint | no |  | ; UNIQUE (uq_inventory_one_item_per_slot); CHECK (ck_inventory_items_slot_no_1_to_3) | Slot occupied by this item within the owner's inventory. |
| `acquired_at` | timestamp with time zone | no | `now()` |  | Timestamp when the item was added to the inventory. |
| `armed_at` | timestamp with time zone | yes |  |  | Timestamp when the item was armed; null if no armed time is stored. |
| `charges_left` | smallint | no | `1` | ; CHECK (ck_inventory_items_charges_left_not_negative) | Remaining uses for a charge-based item; null when no charge count applies. |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | ; PK | Unique ID for a player's seat in a specific session. |
| `session_id` | integer | no |  | ; FK REFERENCES sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_one_seat); UNIQUE (uq_player_nickname) | Game session to which the seat belongs. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_one_seat) | Account occupying the seat. The session and account pair is unique. |
| `nickname` | character varying(20) | no |  | ; UNIQUE (uq_player_nickname) | Display name used by this seat within the session. |
| `coins` | integer | no | `0` | ; CHECK (ck_players_coins_not_negative) | Coin balance recorded for this seat, separate from the leaderboard score. |
| `stealth` | smallint | no | `100` | ; CHECK (ck_players_stealth_0_to_100) | Stealth meter recorded for this seat. |
| `status` | character varying(10) | no | `'active'` | ; CHECK (ck_players_status_valid) | Stored in-game state of the seat, such as escaped or busted. Hub completion is evaluated from recorded answers, not the label alone. |
| `tier_id` | integer | no |  | ; FK REFERENCES vault_tiers(tier_id) ON DELETE RESTRICT | Vault tier assigned to the seat. New players start at EASY. |
| `answered_in_tier` | smallint | no | `0` | ; CHECK (ck_players_answered_not_negative) | Count of questions answered within the seat's assigned tier, as recorded in the schema. |
| `final_score` | integer | no | `0` | ; CHECK (ck_players_final_score_not_negative) | Accumulated gameplay points used for rankings and Hub results. It can increase during play despite the column name. |
| `current_question_id` | integer | yes |  | FK REFERENCES questions(question_id) ON DELETE SET NULL | Optional per-seat reference to a question. The active gameplay route uses the session's question position instead. |
| `question_served_at` | timestamp with time zone | yes |  |  | Optional per-seat question delivery timestamp. The implemented answer timer uses the session's question start timestamp. |

### `question_choices`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no |  | ; PK; FK REFERENCES questions(question_id) ON DELETE CASCADE | Parent question for this answer option. Together with choice_index, it identifies a row in the choice list. |
| `choice_index` | smallint | no |  | ; PK; CHECK (ck_question_choices_index_range) | Zero-based option position within its question. The player API exposes it as choice_id. |
| `choice_text` | character varying(120) | no |  |  | Option text displayed to the player. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `set_id` | integer | no | auto number | ; PK | Unique ID for a host's reusable collection of questions. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT | Account that owns and manages the question set. |
| `title` | character varying(80) | no |  |  | Display title for the question set. |
| `created_at` | timestamp with time zone | no | `now()` |  | Timestamp when the question set was created. |
| `cover_url` | character varying(255) | yes |  |  | Public path for the uploaded cover, or null if no cover is assigned. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | Unique ID for a timed question in a question set. |
| `set_id` | integer | no |  | ; FK REFERENCES question_sets(set_id) ON DELETE CASCADE; UNIQUE (uq_questions_set_position) | Question set that contains the question. |
| `question_text` | character varying(500) | no |  |  | Prompt shown to players. |
| `question_type` | character varying(20) | no |  | ; CHECK (ck_questions_type_known) | Question format, either MULTIPLE_CHOICE or TRUE_FALSE. |
| `correct_index` | smallint | no |  | ; CHECK (ck_questions_correct_index_range) | Server-side index of the correct option. The active-question endpoint does not return it to players. |
| `time_limit_sec` | smallint | no | `20` | ; CHECK (ck_questions_time_limit_positive) | Time limit in seconds used by the game's answer scoring. |
| `position` | integer | no |  | ; UNIQUE (uq_questions_set_position); CHECK (ck_questions_position_positive) | One-based order of the question within the set. Gameplay advances by this position. |

### `reward_offer_options`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `offer_id` | integer | no |  | ; PK; FK REFERENCES reward_offers(offer_id) ON DELETE CASCADE | Parent reward offer. Each row represents one indexed equipment choice in that offer. |
| `option_index` | smallint | no |  | ; PK; CHECK (ck_reward_offer_options_index_1_to_3) | Position of the reward option within the offer, from 1 to 3. |
| `equipment_id` | integer | no |  | ; FK REFERENCES equipment(equipment_id) ON DELETE RESTRICT | Catalog item presented as the reward option. |

### `reward_offers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `offer_id` | integer | no | auto number | ; PK | Unique ID for an equipment reward offer linked to an answer. |
| `answer_id` | integer | no |  | ; FK REFERENCES answers(answer_id) ON DELETE CASCADE; UNIQUE (uq_reward_offer_answer) | Recorded answer associated with the reward offer. |
| `created_at` | timestamp with time zone | no | `now()` |  | Timestamp when the reward offer was created. |
| `is_chosen` | boolean | no | `false` |  | Whether a choice has been made for this offer; it does not identify the selected option. |

### `sabotage_items`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `equipment_id` | integer | no |  | ; PK; FK REFERENCES equipment(equipment_id) ON DELETE CASCADE | Catalog item ID. This subtype describes equipment that can interfere with another player. |
| `sabotage_kind` | character varying(12) | no |  | ; CHECK (ck_sabotage_items_kind_valid) | Interference category. The current schema allows PICKPOCKET. |
| `percent` | smallint | no |  | ; CHECK (ck_sabotage_items_percent_1_to_100) | Configured percentage for the sabotage effect. |

### `sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | Internal primary key for a game played using one question set. |
| `join_code` | character(6) | no |  | ; UNIQUE (sessions_join_code_key); CHECK (ck_sessions_join_code_six_digits) | Unique six-digit code used for public game routes and player joins. |
| `set_id` | integer | no |  | ; FK REFERENCES question_sets(set_id) ON DELETE RESTRICT | Question set used for this game. |
| `status` | character varying(10) | no | `'waiting'` | ; CHECK (ck_sessions_status_valid) | Game lifecycle state: waiting, playing, or ended. |
| `started_at` | timestamp with time zone | yes |  |  | Timestamp when play began; null while the session has not started. |
| `ended_at` | timestamp with time zone | yes |  |  | Timestamp when the host ended the game; null before it ended. |
| `current_position` | integer | yes |  | CHECK (ck_sessions_current_question_state) | One-based position of the active question, or null before a question is active. |
| `question_started_at` | timestamp with time zone | yes |  | CHECK (ck_sessions_current_question_state) | Server timestamp for the current question's start. It is the reference for elapsed answer time. |

### `shop_listings`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `listing_id` | integer | no | auto number | ; PK | Unique ID for an item listing in a session's shop inventory. |
| `session_id` | integer | no |  | ; FK REFERENCES sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_shop_one_listing_per_item) | Game session to which this listing belongs. |
| `equipment_id` | integer | no |  | ; FK REFERENCES equipment(equipment_id) ON DELETE RESTRICT; UNIQUE (uq_shop_one_listing_per_item) | Catalog item listed in the session's shop. |
| `stock` | smallint | no | `0` | ; CHECK (ck_shop_listings_stock_not_negative) | Remaining units recorded for the listing. |

### `special_items`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `equipment_id` | integer | no |  | ; PK; FK REFERENCES equipment(equipment_id) ON DELETE CASCADE | Catalog item ID. This subtype stores items with a special effect. |
| `special_kind` | character varying(12) | no |  | ; CHECK (ck_special_items_kind_valid) | Configured effect category, such as anti-debuff or reversal. |

### `status_effects`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `effect_id` | integer | no | auto number | ; PK | Unique ID for a status effect assigned to a player's seat. |
| `player_id` | integer | no |  | ; FK REFERENCES players(player_id) ON DELETE CASCADE | Player seat affected by this status effect. |
| `effect_type` | character varying(20) | no |  | ; CHECK (ck_status_effects_type_coin_multiplier_or_cursed) | Effect category, either COIN_MULTIPLIER or CURSED. |
| `magnitude` | numeric | no |  |  | Numeric strength of the effect. Its interpretation depends on effect_type. |
| `questions_left` | smallint | no |  | ; CHECK (ck_status_effects_questions_left_not_negative) | Remaining number of questions for which the effect is recorded as active. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Internal primary key for an account. Accounts persist independently of player seats across games. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | Unique school account identifier used to log in and identify players in Hub results. |
| `username` | character varying(30) | no |  | ; UNIQUE (users_username_key) | Unique account handle. The API generates one for new registrations. |
| `email` | character varying(120) | no |  | ; UNIQUE (users_email_key) | Unique email address associated with the account. |
| `password_hash` | character varying(255) | yes |  |  | Bcrypt password hash used for authentication. It can be null and is excluded from account responses. |
| `role` | character varying(10) | no | `'player'` | ; CHECK (ck_users_account_role) | Stored authorization role. The API exposes the corresponding role as PLAYER, HOST, or ADMIN. |
| `full_name` | character varying(80) | no |  |  | Full name supplied for the account. |

### `vault_tiers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `tier_id` | integer | no | auto number | ; PK | Unique ID for a vault difficulty lookup row, shared by participating players. |
| `tier_name` | character varying(10) | no |  | ; UNIQUE (vault_tiers_tier_name_key); CHECK (ck_vault_tiers_name_known) | Unique difficulty label: EASY, NORMAL, or HARD. |
| `coin_multiplier` | numeric | no |  | ; CHECK (ck_vault_tiers_multiplier_positive) | Coin multiplier configured for this difficulty tier. |
| `stealth_penalty` | smallint | no |  | ; CHECK (ck_vault_tiers_penalty_not_negative) | Stealth deduction configured for this difficulty tier. |
| `loot_rate` | numeric | no |  |  | Loot-rate multiplier stored for this difficulty tier. |
| `unlock_threshold` | smallint | no | `0` | ; CHECK (ck_vault_tiers_threshold_not_negative) | Count threshold configured for unlocking the tier. The current gameplay routes do not advance tiers. |

