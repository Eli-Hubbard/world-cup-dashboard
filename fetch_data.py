from statsbombpy import sb
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
import json, warnings
warnings.filterwarnings('ignore')
 
print("Fetching WC 2022 matches...")
matches = sb.matches(competition_id=43, season_id=106)
print(f"Found {len(matches)} matches")
 
player_stats = {}
 
for _, match in matches.iterrows():
    match_id = match['match_id']
    try:
        events = sb.events(match_id=match_id)
    except:
        continue
 
    for player in events['player'].dropna().unique():
        pe = events[events['player'] == player]
        team = pe['team'].iloc[0]
        position = str(pe['position'].iloc[0]) if pd.notna(pe['position'].iloc[0]) else 'Unknown'
        minutes = min(float(pe['minute'].max()), 90)
 
        if player not in player_stats:
            player_stats[player] = {
                'player_name': player,
                'team': team,
                'position': position,
                'minutes': 0,
                'goals': 0,
                'assists': 0,
                'shots': 0,
                'shots_on_target': 0,
                'xg': 0.0,
                'xa': 0.0,
                'key_passes': 0,
                'passes': 0,
                'passes_complete': 0,
                'tackles': 0,
                'interceptions': 0,
                'aerials': 0,
                'aerials_won': 0,
                'dribbles': 0,
                'dribbles_won': 0,
                'pressures': 0,
                'carries': 0,
            }
 
        s = player_stats[player]
        s['minutes'] += minutes
 
        # Shots
        shots = pe[pe['type'] == 'Shot']
        s['shots'] += len(shots)
        s['shots_on_target'] += len(shots[shots['shot_outcome'].isin(['Goal','Saved','Saved To Post'])])
        s['goals'] += len(shots[shots['shot_outcome'] == 'Goal'])
        if 'shot_statsbomb_xg' in shots.columns:
            s['xg'] += shots['shot_statsbomb_xg'].fillna(0).sum()
 
        # Passes
        passes = pe[pe['type'] == 'Pass']
        s['passes'] += len(passes)
        s['passes_complete'] += len(passes[passes['pass_outcome'].isna()])
        s['assists'] += len(passes[passes['pass_goal_assist'] == True]) if 'pass_goal_assist' in passes.columns else 0
        key = passes[passes['pass_switch'].isna() & passes['pass_through_ball'].notna()] if 'pass_through_ball' in passes.columns else pd.DataFrame()
        kp = passes[passes['pass_shot_assist'] == True] if 'pass_shot_assist' in passes.columns else pd.DataFrame()
        s['key_passes'] += len(kp)
        if 'pass_xa' in passes.columns:
            s['xa'] += passes['pass_xa'].fillna(0).sum()
 
        # Defense
        s['tackles'] += len(pe[pe['type'] == 'Tackle'])
        s['interceptions'] += len(pe[pe['type'] == 'Interception'])
        aerials = pe[pe['type'] == 'Duel']
        s['aerials'] += len(aerials)
        s['aerials_won'] += len(aerials[aerials['duel_outcome'].isin(['Won','Success In Play','Success Out'])])
 
        # Dribbles
        dribs = pe[pe['type'] == 'Dribble']
        s['dribbles'] += len(dribs)
        s['dribbles_won'] += len(dribs[dribs['dribble_outcome'] == 'Complete'])
 
        # Pressures & carries
        s['pressures'] += len(pe[pe['type'] == 'Pressure'])
        s['carries'] += len(pe[pe['type'] == 'Carry'])
 
# Build dataframe
df = pd.DataFrame(list(player_stats.values()))
df = df[df['minutes'] >= 90].copy()  # at least 90 mins total
 
# Per-90 stats
p90 = df['minutes'] / 90
df['shots_per90']               = (df['shots'] / p90).round(2)
df['shots_on_target_per90']     = (df['shots_on_target'] / p90).round(2)
df['xg_per90']                  = (df['xg'] / p90).round(3)
df['xa_per90']                  = (df['xa'] / p90).round(3)
df['key_passes_per90']          = (df['key_passes'] / p90).round(2)
df['pass_accuracy']             = (df['passes_complete'] / df['passes'].replace(0,1) * 100).round(1)
df['tackles_per90']             = (df['tackles'] / p90).round(2)
df['interceptions_per90']       = (df['interceptions'] / p90).round(2)
df['aerials_won_per90']         = (df['aerials_won'] / p90).round(2)
df['dribbles_won_per90']        = (df['dribbles_won'] / p90).round(2)
df['pressures_per90']           = (df['pressures'] / p90).round(2)
df['progressive_carries_per90'] = (df['carries'] / p90).round(2)
 
# Position group
def pos_group(pos):
    pos = str(pos).lower()
    if 'keeper' in pos or 'gk' in pos: return 'GK'
    if 'back' in pos or 'defender' in pos or 'wing back' in pos: return 'DEF'
    if 'midfield' in pos or 'mid' in pos: return 'MID'
    if 'forward' in pos or 'wing' in pos or 'striker' in pos or 'attack' in pos: return 'FWD'
    return 'MID'
 
df['pos_group'] = df['position'].apply(pos_group)
 
# Rating engine
def compute_rating(row):
    g = row['pos_group']
    attack  = (row['goals']/max(row['minutes']/90,0.1))*9 + row['xg_per90']*3 + row['shots_on_target_per90']*0.5
    create  = (row['assists']/max(row['minutes']/90,0.1))*7 + row['xa_per90']*3 + row['key_passes_per90']*0.4
    possess = row['pass_accuracy']/10 + row['progressive_carries_per90']*0.3
    defend  = row['tackles_per90']*0.5 + row['interceptions_per90']*0.5 + row['aerials_won_per90']*0.3
    activity= row['pressures_per90']*0.2 + row['dribbles_won_per90']*0.3
    if g == 'FWD':   return attack*0.40 + create*0.25 + possess*0.10 + defend*0.05 + activity*0.20
    elif g == 'MID': return attack*0.20 + create*0.30 + possess*0.20 + defend*0.15 + activity*0.15
    elif g == 'DEF': return attack*0.05 + create*0.10 + possess*0.20 + defend*0.45 + activity*0.20
    else:            return possess*0.40 + defend*0.30 + activity*0.30
 
df['raw_score'] = df.apply(compute_rating, axis=1)
 
for g in df['pos_group'].unique():
    mask = df['pos_group'] == g
    mn, mx = df.loc[mask,'raw_score'].min(), df.loc[mask,'raw_score'].max()
    if mx > mn:
        df.loc[mask,'rating'] = 5.0 + (df.loc[mask,'raw_score'] - mn)/(mx - mn) * 4.5
    else:
        df.loc[mask,'rating'] = 7.0
 
df['rating'] = df['rating'].round(1)
 
# KMeans clustering
cluster_features = [
    'xg_per90','xa_per90','key_passes_per90','pass_accuracy',
    'tackles_per90','interceptions_per90','dribbles_won_per90',
    'pressures_per90','progressive_carries_per90'
]
df_cluster = df[cluster_features].fillna(0)
scaler = StandardScaler()
X = scaler.fit_transform(df_cluster)
km = KMeans(n_clusters=4, random_state=42, n_init=10)
df['cluster'] = km.fit_predict(X)
 
centers = pd.DataFrame(scaler.inverse_transform(km.cluster_centers_), columns=cluster_features)
label_map = {}
for idx, row in centers.iterrows():
    if row['tackles_per90'] == centers['tackles_per90'].max():
        label_map[idx] = 'Defensive Anchor'
    elif row['xa_per90'] == centers['xa_per90'].max() or row['key_passes_per90'] == centers['key_passes_per90'].max():
        label_map[idx] = 'Creative Playmaker'
    elif row['xg_per90'] == centers['xg_per90'].max():
        label_map[idx] = 'Goal Threat'
    else:
        label_map[idx] = 'Wide Carrier'
 
df['style'] = df['cluster'].map(label_map)
 
# Final columns
keep = [
    'player_name','team','position','pos_group','minutes',
    'goals','assists','shots_per90','shots_on_target_per90',
    'xg_per90','xa_per90','key_passes_per90','pass_accuracy',
    'tackles_per90','interceptions_per90','aerials_won_per90',
    'dribbles_won_per90','pressures_per90','progressive_carries_per90',
    'rating','style'
]
df = df[keep].copy()
df['minutes'] = df['minutes'].astype(int)
 
print(f"\nTotal players: {len(df)}")
print(df[['player_name','team','position','rating','style']].sort_values('rating', ascending=False).head(10))
print("\nStyle counts:")
print(df['style'].value_counts())
 
records = df.to_dict(orient='records')
with open('src/real_data.json', 'w') as f:
    json.dump(records, f, indent=2)
 
print(f"\nSaved {len(records)} players to src/real_data.json")