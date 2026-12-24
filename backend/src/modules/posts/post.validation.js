function isGitHubRepoUrl(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    if (!['github.com', 'www.github.com'].includes(url.hostname.toLowerCase())) return false;
    const pathParts = url.pathname.split('/').filter(Boolean);
    return pathParts.length >= 2;
  } catch {
    return false;
  }
}

function parseContentSections(content) {
  if (typeof content !== 'string') return null;
  const trimmed = content.trim();
  if (!trimmed.startsWith('[')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((entry) => Array.isArray(entry) && entry.length >= 2)
    ) {
      return parsed;
    }
  } catch {
    // Not a sections payload, validate it as plain markdown below.
  }
  return null;
}

function validateContent(content) {
  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return 'Content required';
  }

  const sections = parseContentSections(content);
  if (sections) {
    for (const [name, body] of sections) {
      const sectionName = String(name ?? '').trim();
      const sectionBody = typeof body === 'string' ? body : '';
      if (!sectionName) return 'Each section needs a title';
      if (sectionBody.trim().length === 0) {
        return `Content required for section "${sectionName}"`;
      }
      if (sectionBody.length > 50000) {
        return `Content too long in section "${sectionName}" (max 50000 characters)`;
      }
    }
    return null;
  }

  if (content.trim().length < 20) return 'Content must be at least 20 characters';
  if (content.length > 50000) return 'Content too long (max 50000 characters)';
  return null;
}

function validateTags(tags) {
  if (!Array.isArray(tags)) return 'Tags must be an array';
  if (tags.length === 0) return 'At least one tag required';
  if (tags.length > 4) return 'Maximum 4 tags allowed';
  for (const tag of tags) {
    if (typeof tag !== 'string' || tag.trim().length === 0) return 'Each tag must be a non-empty string';
  }
  return null;
}

function validateCreatePost(body) {
  if (!body || typeof body !== 'object') return 'Invalid request body';
  const { title, content, githubUrl } = body;

  if (!title || typeof title !== 'string' || title.trim().length === 0) return 'Title required';
  if (title.trim().length < 5) return 'Title must be at least 5 characters';
  if (title.length > 100) return 'Title too long (max 100 characters)';

  const contentErr = validateContent(content);
  if (contentErr) return contentErr;

  if (githubUrl !== undefined) {
    if (typeof githubUrl !== 'string') return 'Invalid GitHub URL';
    if (githubUrl.trim() && !isGitHubRepoUrl(githubUrl.trim())) {
      return 'Invalid GitHub repository URL';
    }
  }

  if (body.tags !== undefined) {
    let parsed;
    try {
      parsed = typeof body.tags === 'string' ? JSON.parse(body.tags) : body.tags;
    } catch {
      return 'Invalid tags format';
    }
    const tagErr = validateTags(parsed);
    if (tagErr) return tagErr;
  }

  if (body.images !== undefined) {
    let parsed;
    try {
      parsed = typeof body.images === 'string' ? JSON.parse(body.images) : body.images;
    } catch {
      return 'Invalid images format';
    }
    if (!Array.isArray(parsed)) return 'Images must be an array';
    if (parsed.length > 5) return 'Maximum 5 images allowed';
  }

  return null;
}

function validateUpdatePost(body) {
  const { title, content } = body || {};
  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) return 'Title cannot be empty';
    if (title.trim().length < 5) return 'Title must be at least 5 characters';
    if (title.length > 100) return 'Title too long (max 100 characters)';
  }
  if (content !== undefined) {
    const contentErr = validateContent(content);
    if (contentErr) return contentErr;
  }
  if (body.githubUrl !== undefined) {
    if (typeof body.githubUrl !== 'string') return 'Invalid GitHub URL';
    if (body.githubUrl.trim() && !isGitHubRepoUrl(body.githubUrl.trim())) {
      return 'Invalid GitHub repository URL';
    }
  }
  if (body.tags !== undefined) {
    let parsed;
    try {
      parsed = typeof body.tags === 'string' ? JSON.parse(body.tags) : body.tags;
    } catch {
      return 'Invalid tags format';
    }
    const tagErr = validateTags(parsed);
    if (tagErr) return tagErr;
  }
  return null;
}

module.exports = { validateCreatePost, validateUpdatePost };
