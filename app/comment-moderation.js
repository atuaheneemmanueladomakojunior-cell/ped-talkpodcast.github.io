/* PED-Talk comment moderation engine.
 * Explainable first-pass rules; designed to run before comments are stored or displayed.
 * It deliberately distinguishes harmful personal attacks from respectful criticism.
 */
(function (root) {
  'use strict';

  const TARGETED_INSULTS = [
    'idiot', 'moron', 'fool', 'loser', 'worthless', 'useless', 'pathetic',
    'stupid', 'dumb', 'clown', 'shut up', 'piece of trash', 'piece of shit'
  ];
  const THREAT_PATTERNS = [
    /\b(i|we)\s+(will|am going to|are going to)\s+(kill|hurt|beat|attack|find)\s+(you|him|her|them)\b/i,
    /\b(kill|hurt|beat|attack)\s+you\b/i,
    /\b(go\s+die|drop\s+dead|kys)\b/i
  ];
  const HATE_TARGET_PATTERNS = [
    /\b(go back to your country|your kind (doesn't|does not) belong|people like you (don't|do not) belong)\b/i,
    /\b(should be (eliminated|enslaved|wiped out)|are not real (people|citizens))\b/i
  ];
  const TARGETING_PATTERNS = [
    /\byou\s+(are|re|sound|look)\s+(an?\s+)?(idiot|moron|fool|loser|worthless|useless|pathetic|stupid|dumb|clown)\b/i,
    /\b(you|your family)\s+(are|is)\s+(trash|disgusting|worthless)\b/i,
    /\b(shut\s+your\s+mouth|nobody\s+likes\s+you)\b/i,
    /\byou\s+(are|re)\s+(a\s+)?(piece\s+of\s+trash|piece\s+of\s+shit)\b/i
  ];
  const POSITIVE_CUES = [
    /\b(you can do it|keep going|keep it up|don't give up|never give up)\b/i,
    /\b(proud of you|believe in you|we believe in you|you matter)\b/i,
    /\b(inspiring|inspired|encourag\w*|motiv\w*|hopeful|blessed|grateful|thank you|thanks|well done|beautifully said)\b/i,
    /\b(strong|courage|brave|resilient|persevere|growth|progress|faith|love|kindness|wisdom)\b/i,
    /\b(this helped me|needed to hear this|this gives me hope|this changed my perspective)\b/i
  ];
  const CONSTRUCTIVE_CUES = [
    /\b(i respectfully disagree|i see it differently|another perspective)\b/i,
    /\b(consider|perhaps|i suggest|could improve|one thing to add|helpful feedback)\b/i,
    /\b(i understand your point|thanks for explaining|good point)\b/i
  ];
  const PROFANITY_CUES = /\b(fuck|fucking|shit|bitch|asshole|bastard)\b/i;
  const SPAM_CUES = /\b(crypto giveaway|double your money|claim your prize|free followers|dm me to invest|guaranteed returns)\b/i;

  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFKC')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/https?:\/\/\S+/gi, ' [link] ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function countMatches(text, patterns) {
    return patterns.reduce((total, pattern) => total + (pattern.test(text) ? 1 : 0), 0);
  }

  function classifyComment(rawText, options) {
    const text = normalize(rawText);
    const opts = options || {};
    const reasons = [];
    if (!text) return { action: 'review', category: 'empty', score: 0, reasons: ['empty-comment'], normalizedText: text };
    if (text.length > 1000) return { action: 'review', category: 'length', score: 0, reasons: ['comment-too-long'], normalizedText: text };

    const threats = countMatches(text, THREAT_PATTERNS);
    const hateTargeting = countMatches(text, HATE_TARGET_PATTERNS);
    const targeted = countMatches(text, TARGETING_PATTERNS);
    const insultWords = TARGETED_INSULTS.filter(word => new RegExp('(^|[^a-z])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])', 'i').test(text));
    const spam = SPAM_CUES.test(text);
    const links = (String(rawText || '').match(/https?:\/\//gi) || []).length;
    const repeated = /(.)\1{7,}/u.test(text) || /\b(\w{2,})(?:\s+\1){4,}\b/i.test(text);

    if (threats) {
      reasons.push('threat-or-self-harm-taunt');
      return { action: 'block', category: 'threat', score: 0, reasons, normalizedText: text };
    }
    if (hateTargeting) {
      reasons.push('identity-based-harassment');
      return { action: 'block', category: 'hate', score: 0, reasons, normalizedText: text };
    }
    if (targeted) {
      reasons.push('targeted-personal-insult');
      return { action: 'block', category: 'abuse', score: 0, reasons, normalizedText: text };
    }
    if (spam || links >= 3 || repeated) {
      reasons.push(spam ? 'known-spam-phrase' : links >= 3 ? 'excessive-links' : 'repetitive-content');
      return { action: 'block', category: 'spam', score: 0, reasons, normalizedText: text };
    }
    if (PROFANITY_CUES.test(text) || insultWords.length) {
      reasons.push('possible-profanity-or-insult-needs-context');
      return { action: 'review', category: 'language-review', score: 0, reasons, normalizedText: text };
    }

    const positive = countMatches(text, POSITIVE_CUES);
    const constructive = countMatches(text, CONSTRUCTIVE_CUES);
    let score = 0;
    if (positive) { score += Math.min(positive * 3, 8); reasons.push('encouraging-or-inspiring'); }
    if (constructive) { score += Math.min(constructive * 2, 4); reasons.push('constructive-contribution'); }
    if (text.length >= 35 && text.length <= 500) score += 1;
    if (opts.isFirstTimePoster) score += 0; // No ranking penalty or boost based on identity.

    return {
      action: 'allow',
      category: positive ? 'encouragement' : constructive ? 'constructive' : 'general',
      score,
      reasons: reasons.length ? reasons : ['no-policy-violation-detected'],
      normalizedText: text
    };
  }

  function rankComments(comments) {
    return (Array.isArray(comments) ? comments : [])
      .map((comment, index) => {
        const result = classifyComment(comment && comment.text);
        return { comment, moderation: result, originalIndex: index };
      })
      .filter(item => item.moderation.action === 'allow')
      .sort((a, b) => b.moderation.score - a.moderation.score || a.originalIndex - b.originalIndex);
  }

  const api = { normalize, classifyComment, rankComments };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PEDTalkCommentModeration = api;
})(typeof window !== 'undefined' ? window : globalThis);
