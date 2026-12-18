function calculateProfileCompletion(user) {
  if (!user) return { percentage: 0, completed: [], missing: [] };

  const checks = [
    { key: 'avatar', label: 'Profile photo', done: Boolean(user.avatar) },
    { key: 'phone', label: 'Phone number', done: Boolean(user.phone && user.phone.trim()) },
    { key: 'location', label: 'Preferred city & area', done: Boolean(user.location?.city && user.location?.area) },
    { key: 'budget', label: 'Monthly budget', done: Boolean(user.budget?.max > 0) },
    { key: 'bio', label: 'Short bio', done: Boolean(user.bio && user.bio.trim().length >= 10) },
    {
      key: 'lifestyle',
      label: 'Lifestyle preferences',
      done: Boolean(user.lifestyle?.sleepSchedule && user.lifestyle?.cleanliness && user.lifestyle?.smoking),
    },
    {
      key: 'verification',
      label: 'Identity verification',
      done: user.verification?.status === 'verified',
    },
  ];

  const completed = checks.filter((c) => c.done).map((c) => c.label);
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  const percentage = Math.round((completed.length / checks.length) * 100);

  return { percentage, completed, missing };
}

function calculateCompatibility(userA, userB) {
  if (!userA || !userB) return { score: 0, matchedTraits: [] };

  let score = 0;
  const matchedTraits = [];

  // 1. Location match (up to 25 points)
  const cityA = (userA.location?.city || '').trim().toLowerCase();
  const cityB = (userB.location?.city || '').trim().toLowerCase();
  const areaA = (userA.location?.area || '').trim().toLowerCase();
  const areaB = (userB.location?.area || '').trim().toLowerCase();

  if (cityA && cityB) {
    if (cityA === cityB) {
      score += 15;
      matchedTraits.push(`Same city (${userB.location.city})`);
      if (areaA && areaB && areaA === areaB) {
        score += 10;
        matchedTraits.push(`Same area (${userB.location.area})`);
      } else if (areaA && areaB && (areaA.includes(areaB) || areaB.includes(areaA))) {
        score += 6;
      }
    }
  } else {
    score += 10; // neutral if location not yet set
  }

  // 2. Budget overlap (up to 25 points)
  const minA = Number(userA.budget?.min ?? 0);
  const maxA = Number(userA.budget?.max ?? 0);
  const minB = Number(userB.budget?.min ?? 0);
  const maxB = Number(userB.budget?.max ?? 0);

  if (maxA > 0 && maxB > 0) {
    const overlapMin = Math.max(minA, minB);
    const overlapMax = Math.min(maxA, maxB);
    if (overlapMax >= overlapMin) {
      const spanA = Math.max(maxA - minA, 100);
      const spanB = Math.max(maxB - minB, 100);
      const overlap = Math.max(overlapMax - overlapMin, 50);
      const ratio = Math.min(1, overlap / Math.min(spanA, spanB));
      score += Math.round(15 + ratio * 10);
      matchedTraits.push('Compatible budget');
    } else {
      const gap = overlapMin - overlapMax;
      if (gap <= 200) score += 10;
      else if (gap <= 400) score += 5;
    }
  } else {
    score += 12;
  }

  // 3. Lifestyle preferences (up to 50 points across 4 core attributes)
  const weights = [
    { key: 'sleepSchedule', weight: 13, label: 'Sleep schedule' },
    { key: 'cleanliness', weight: 14, label: 'Cleanliness' },
    { key: 'smoking', weight: 14, label: 'Smoking preference' },
    { key: 'pets', weight: 9, label: 'Pet preference' },
  ];

  const lifeA = userA.lifestyle || {};
  const lifeB = userB.lifestyle || {};

  for (const item of weights) {
    const valA = lifeA[item.key];
    const valB = lifeB[item.key];
    if (!valA || !valB) {
      score += Math.round(item.weight * 0.5);
      continue;
    }
    if (valA === valB) {
      score += item.weight;
      matchedTraits.push(`${item.label}: ${valB}`);
    } else if (valA === 'Flexible' || valB === 'Flexible') {
      score += Math.round(item.weight * 0.7);
    } else if (
      item.key === 'cleanliness' &&
      ((valA === 'Neat Freak' && valB === 'Tidy') || (valA === 'Tidy' && valB === 'Neat Freak'))
    ) {
      score += Math.round(item.weight * 0.5);
    }
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    matchedTraits: matchedTraits.slice(0, 5),
  };
}

function sanitizeUser(user) {
  if (!user) return null;
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete plain.password;
  delete plain.emailOtp;
  return plain;
}

module.exports = {
  calculateProfileCompletion,
  calculateCompatibility,
  sanitizeUser,
};
