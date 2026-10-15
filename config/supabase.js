/**
 * CareerPilot AI - Supabase Client & Database Controller (config/supabase.js)
 * Manages cloud persistence for API logs, resumes, job fits, and interview practice
 */

const { createClient } = require('@supabase/supabase-js');

const rawUrl = process.env.SUPABASE_URL || '';
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

const isRealSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('https://') && 
  !supabaseUrl.includes('your-project')
);

let supabase = null;

if (isRealSupabaseConfigured) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log(`⚡ Supabase Client Connected: ${supabaseUrl}`);
  } catch (err) {
    console.warn('⚠️ Supabase initialization failed:', err.message);
  }
} else {
  console.log('ℹ️ Supabase not yet configured in .env (running in local memory/cache mode).');
  console.log('   To enable Supabase cloud database, add your SUPABASE_URL and SUPABASE_ANON_KEY in .env');
}

const SupabaseService = {
  isConfigured() {
    return isRealSupabaseConfigured && Boolean(supabase);
  },

  async logApiUsage(entry) {
    if (!this.isConfigured()) return { local: true };
    try {
      const { data, error } = await supabase
        .from('api_usage_logs')
        .insert([{
          feature: entry.feature,
          provider: entry.provider,
          model: entry.model,
          input_tokens: entry.inputTokens,
          output_tokens: entry.outputTokens,
          total_tokens: entry.totalTokens,
          cost_usd: entry.cost,
          latency_ms: entry.latencyMs,
          status: entry.status,
          created_at: entry.timestamp || new Date().toISOString()
        }]);

      if (error) {
        console.warn('Supabase logApiUsage error:', error.message);
      }
      return { data, error };
    } catch (e) {
      console.warn('Supabase logApiUsage exception:', e.message);
      return { error: e.message };
    }
  },

  async saveResume(resume) {
    if (!this.isConfigured()) return { local: true };
    try {
      const { data, error } = await supabase
        .from('resumes')
        .insert([{
          candidate_name: resume.candidateName || 'Candidate',
          detected_role: resume.detectedTitle,
          ats_score: resume.atsScore,
          ats_rating: resume.atsRating,
          summary: resume.summary,
          skills: resume.skillsCategorized,
          strengths: resume.strengths,
          improvements: resume.improvements,
          created_at: new Date().toISOString()
        }]);
      return { data, error };
    } catch (e) {
      return { error: e.message };
    }
  },

  async saveInterviewSession(session) {
    if (!this.isConfigured()) return { local: true };
    try {
      const { data, error } = await supabase
        .from('interview_sessions')
        .insert([{
          target_role: session.targetRole,
          question: session.question,
          candidate_answer: session.answer,
          score_out_of_10: session.score,
          feedback: session.feedback,
          created_at: new Date().toISOString()
        }]);
      return { data, error };
    } catch (e) {
      return { error: e.message };
    }
  },

  async saveJobMatches(matches) {
    if (!this.isConfigured() || !Array.isArray(matches)) return { local: true };
    try {
      const records = matches.map(m => ({
        job_title: m.title || m.jobTitle || 'Role',
        company: m.company || 'Tech Company',
        match_percentage: m.matchPercentage || m.score || 0,
        fit_badge: m.fitBadge || 'Matched',
        matched_skills: m.matchedSkills || [],
        missing_skills: m.missingSkills || [],
        tailoring_recommendation: m.tailoringAdvice || m.tailoringRecommendation || '',
        created_at: new Date().toISOString()
      }));
      const { data, error } = await supabase.from('job_matches').insert(records);
      return { data, error };
    } catch (e) {
      return { error: e.message };
    }
  },

  async fetchAggregatedUsage() {
    if (!this.isConfigured()) return null;
    try {
      const { data, error } = await supabase
        .from('api_usage_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('⚠️ Supabase fetchAggregatedUsage error:', error.message);
        return null;
      }

      if (!data || data.length === 0) {
        return {
          totalSpent: 0,
          totalInputTokens: 0,
          totalOutputTokens: 0,
          totalTokens: 0,
          history: []
        };
      }

      let totalSpent = 0;
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let totalTokens = 0;

      const history = data.map((row, idx) => {
        const cost = Number(row.cost_usd || 0);
        const inTok = Number(row.input_tokens || 0);
        const outTok = Number(row.output_tokens || 0);
        const tot = Number(row.total_tokens || (inTok + outTok));

        totalSpent += cost;
        totalInputTokens += inTok;
        totalOutputTokens += outTok;
        totalTokens += tot;

        return {
          id: row.id || `req_cloud_${idx}`,
          timestamp: row.created_at || new Date().toISOString(),
          feature: row.feature || 'ai-operation',
          provider: row.provider || 'claude',
          model: row.model || 'Claude Sonnet 4.5',
          executionMode: 'live',
          inputTokens: inTok,
          outputTokens: outTok,
          totalTokens: tot,
          cost: cost,
          latencyMs: row.latency_ms || 300,
          status: row.status || 'SUCCESS'
        };
      });

      return {
        totalSpent: Number(totalSpent.toFixed(6)),
        totalInputTokens,
        totalOutputTokens,
        totalTokens,
        history
      };
    } catch (e) {
      console.warn('⚠️ Supabase fetchAggregatedUsage exception:', e.message);
      return null;
    }
  },

  async ping() {
    if (!this.isConfigured()) return { connected: false, message: 'Supabase not configured' };
    try {
      const { data, error } = await supabase.from('api_usage_logs').select('id').limit(1);
      if (error) throw error;
      return { connected: true, sample: data };
    } catch (e) {
      return { connected: false, error: e.message };
    }
  }
};

module.exports = SupabaseService;
