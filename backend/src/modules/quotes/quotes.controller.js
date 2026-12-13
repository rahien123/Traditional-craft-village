import { ok } from '../../common/utils/response.util.js';
import * as quotesService from './quotes.service.js';
import { sendQuote as sendQuoteWorkflow } from '../../workflows/send-quote.workflow.js';

/**
 * #30 GET /api/v1/quotes
 */
export async function getQuotes(req, res) {
  const { items, meta } = await quotesService.listQuotes(req.user, req.valid.query);
  return ok(res, items, meta);
}

/**
 * #31 GET /api/v1/quotes/:id
 */
export async function getQuoteDetail(req, res) {
  const quote = await quotesService.getQuoteDetail(req.user, req.valid.params.id);
  return ok(res, quote);
}

/**
 * #32 POST /api/v1/quotes
 */
export async function createQuote(req, res) {
  const quote = await quotesService.createQuote(req.user, req.valid.body);
  return ok(res, quote, undefined, 201);
}

/**
 * #33 PUT /api/v1/quotes/:id
 */
export async function updateQuote(req, res) {
  const quote = await quotesService.updateQuote(req.user, req.valid.params.id, req.valid.body);
  return ok(res, quote);
}

/**
 * #34 POST /api/v1/quotes/:id/send
 */
export async function sendQuote(req, res) {
  const quote = await sendQuoteWorkflow(req.user, req.valid.params.id, req.valid.body);
  return ok(res, quote);
}

/**
 * #35 POST /api/v1/quotes/:id/bids
 */
export async function upsertBid(req, res) {
  const { bid, isCreate } = await quotesService.upsertBid(
    req.user,
    req.valid.params.id,
    req.valid.body
  );
  return ok(res, bid, undefined, isCreate ? 201 : 200);
}
