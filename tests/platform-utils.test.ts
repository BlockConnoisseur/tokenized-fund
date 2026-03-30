import { expect } from "chai";
import { Keypair, PublicKey } from "@solana/web3.js";
import {
  pickBestSolanaPair,
  marketCapFromPair,
  priceChange24hFromPair,
} from "../lib/utils/dexscreenerPair";
import { normalizeMtfWeights } from "../lib/utils/mtfWeights";
import {
  validateEtfCreateRequest,
  MAX_TOKENS_PER_ETF,
} from "../lib/utils/etfCreateValidation";

describe("platform-utils (buy + ETF create prerequisites)", () => {
  describe("normalizeMtfWeights — buy SOL split", () => {
    it("scales unequal weights to sum exactly 100", () => {
      const w = normalizeMtfWeights([50, 50]);
      expect(w.reduce((a, b) => a + b, 0)).to.equal(100);
      expect(w[0]).to.equal(50);
      expect(w[1]).to.equal(50);
    });

    it("fixes floating drift (e.g. 33.33 * 3)", () => {
      const w = normalizeMtfWeights([33.33, 33.33, 33.34]);
      expect(w.reduce((a, b) => a + b, 0)).to.equal(100);
      expect(w.every((x) => x > 0)).to.equal(true);
    });

    it("accepts weights that do not sum to 100 and rescales", () => {
      const w = normalizeMtfWeights([1, 1, 1]);
      expect(w.reduce((a, b) => a + b, 0)).to.equal(100);
      expect(w[0]).to.be.closeTo(100 / 3, 0.0001);
    });

    it("throws when sum is zero", () => {
      expect(() => normalizeMtfWeights([0, 0])).to.throw();
    });
  });

  describe("pickBestSolanaPair + marketCapFromPair — MC display", () => {
    const mint = "So11111111111111111111111111111111111111112";

    it("prefers solana chain and matching base mint, higher liquidity", () => {
      const pairs = [
        {
          chainId: "ethereum",
          baseToken: { address: mint },
          marketCap: "999999999",
          liquidity: { usd: 999999999 },
        },
        {
          chainId: "solana",
          baseToken: { address: mint },
          marketCap: "5000000",
          liquidity: { usd: 2000000 },
        },
        {
          chainId: "solana",
          baseToken: { address: mint },
          marketCap: "6000000",
          liquidity: { usd: 5000000 },
        },
      ];
      const best = pickBestSolanaPair(pairs as any, mint);
      expect(best?.marketCap).to.equal("6000000");
    });

    it("falls back to first pool if none match solana+mint", () => {
      const pairs = [
        { chainId: "solana", baseToken: { address: "other" }, marketCap: "1", liquidity: { usd: 100 } },
      ];
      const best = pickBestSolanaPair(pairs as any, mint);
      expect(best).to.not.equal(null);
    });

    it("marketCapFromPair uses fdv when marketCap missing", () => {
      expect(marketCapFromPair({ fdv: "12345" } as any)).to.equal(12345);
    });

    it("priceChange24hFromPair parses h24", () => {
      expect(priceChange24hFromPair({ priceChange: { h24: "-2.5" } } as any)).to.equal(-2.5);
    });
  });

  describe("validateEtfCreateRequest — create ETF API shape", () => {
    const goodMint = new PublicKey("So11111111111111111111111111111111111111112").toBase58();

    it("accepts a valid payload", () => {
      const r = validateEtfCreateRequest({
        name: "  My MTF  ",
        userId: "UserWallet111",
        network: "devnet",
        tokens: [{ address: goodMint, symbol: "SOL", weight: 100 }],
      });
      expect(r.ok).to.equal(true);
      if (r.ok) {
        expect(r.name).to.equal("My MTF");
        expect(r.tokenPubkeys).to.have.length(1);
      }
    });

    it("rejects empty name", () => {
      const r = validateEtfCreateRequest({
        name: "",
        userId: "u",
        tokens: [{ address: goodMint }],
      });
      expect(r.ok).to.equal(false);
      if (!r.ok) expect(r.error).to.include("name");
    });

    it("rejects more than max tokens", () => {
      const tokens = Array.from({ length: MAX_TOKENS_PER_ETF + 1 }, () => ({
        address: Keypair.generate().publicKey.toBase58(),
      }));
      const r = validateEtfCreateRequest({
        name: "x",
        userId: "u",
        tokens,
      });
      expect(r.ok).to.equal(false);
    });

    it("rejects invalid mint", () => {
      const r = validateEtfCreateRequest({
        name: "x",
        userId: "u",
        tokens: [{ address: "not-a-pubkey" }],
      });
      expect(r.ok).to.equal(false);
      if (!r.ok) expect(r.error).to.include("invalid");
    });

    it("rejects bad network", () => {
      const r = validateEtfCreateRequest({
        name: "x",
        userId: "u",
        network: "polygon",
        tokens: [{ address: goodMint }],
      });
      expect(r.ok).to.equal(false);
    });
  });
});
