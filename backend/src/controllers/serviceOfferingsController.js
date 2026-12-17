'use strict';
const {
  listAdminOfferings, listPublicOfferings, createOffering,
  findOffering, updateOffering,
} = require('../services/serviceOfferingsService');

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
const validId = (value) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

function parseFields(body, { partial = false } = {}) {
  if (!isObject(body)) return { error: 'Provide a JSON object.' };
  const known = ['title', 'detail', 'displayOrder', 'isActive'];
  if (Object.keys(body).some((key) => ![...known, 'serviceId'].includes(key))) {
    return { error: 'Request contains unsupported fields.' };
  }
  if (partial && !known.some((key) => own(body, key))) {
    return { error: 'Provide at least one editable field.' };
  }
  const values = {};
  if (!partial || own(body, 'title')) {
    if (typeof body.title !== 'string') return { error: 'Title is required.' };
    const title = body.title.trim();
    if (title.length < 2 || title.length > 160) return { error: 'Title must be 2–160 characters.' };
    values.title = title;
  }
  if (!partial || own(body, 'detail')) {
    if (body.detail !== null && body.detail !== undefined && typeof body.detail !== 'string') {
      return { error: 'Detail must be text or null.' };
    }
    const detail = (body.detail || '').trim();
    if (detail.length > 240) return { error: 'Detail must not exceed 240 characters.' };
    values.detail = detail || null;
  }
  if (!partial || own(body, 'displayOrder')) {
    const value = body.displayOrder === undefined ? 0 : body.displayOrder;
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 9999) {
      return { error: 'Display order must be an integer from 0 to 9999.' };
    }
    values.displayOrder = value;
  }
  if (!partial || own(body, 'isActive')) {
    const value = body.isActive === undefined ? true : body.isActive;
    if (typeof value !== 'boolean') return { error: 'isActive must be a boolean.' };
    values.isActive = value;
  }
  return { values };
}

async function publicList(req, res, next) {
  try {
    const offerings = await listPublicOfferings();
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, count: offerings.length, offerings });
  } catch (error) { return next(error); }
}

async function adminList(req, res, next) {
  try {
    const offerings = await listAdminOfferings();
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, count: offerings.length, offerings });
  } catch (error) { return next(error); }
}

async function adminCreate(req, res, next) {
  const parsed = parseFields(req.body);
  const serviceId = validId(req.body?.serviceId);
  if (parsed.error || !serviceId) return res.status(400).json({ success: false, message: parsed.error || 'Valid serviceId is required.' });
  try {
    const offering = await createOffering({ serviceId, ...parsed.values });
    if (!offering) return res.status(404).json({ success: false, message: 'Service not found.' });
    res.set('Cache-Control', 'no-store');
    return res.status(201).json({ success: true, message: 'Service offering created.', offering });
  } catch (error) {
    if (error.number === 547) return res.status(400).json({ success: false, message: 'Related service is unavailable.' });
    return next(error);
  }
}

async function adminUpdate(req, res, next) {
  const id = validId(req.params.id);
  const parsed = parseFields(req.body, { partial: true });
  if (!id || parsed.error || own(req.body || {}, 'serviceId')) {
    return res.status(400).json({ success: false, message: !id ? 'Invalid offering ID.' : parsed.error || 'Moving an offering to another service is not supported.' });
  }
  try {
    const existing = await findOffering(id);
    if (!existing) return res.status(404).json({ success: false, message: 'Offering not found.' });
    const offering = await updateOffering(id, {
      title: parsed.values.title ?? existing.title,
      detail: own(parsed.values, 'detail') ? parsed.values.detail : existing.detail,
      displayOrder: parsed.values.displayOrder ?? existing.display_order,
      isActive: parsed.values.isActive ?? Boolean(existing.is_active),
    });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, message: 'Service offering updated.', offering });
  } catch (error) { return next(error); }
}

module.exports = { publicList, adminList, adminCreate, adminUpdate };
