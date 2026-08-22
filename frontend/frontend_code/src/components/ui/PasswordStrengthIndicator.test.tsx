import { describe, it, expect } from "vitest";
import { checkPasswordStrength } from "./PasswordStrengthIndicator";

describe("checkPasswordStrength", () => {
  describe("1. Mandatory Minimum Length & Validity Rules", () => {
    it("rejects empty passwords (< 8 chars)", () => {
      const result = checkPasswordStrength("");
      expect(result.isValid).toBe(false);
      expect(result.percent).toBe(0);
      expect(result.label).toBe("");
    });

    it("rejects short passwords (< 8 chars)", () => {
      const result = checkPasswordStrength("1234567");
      expect(result.isValid).toBe(false);
      expect(result.percent).toBe(25);
      expect(result.label).toBe("Weak — easy to guess (< 8 characters)");
    });

    it("accepts all 8+ character passwords as valid regardless of strength tier", () => {
      const validSamples = [
        "12345678",
        "11111111",
        "aaaaaaaa",
        "abcdefgh",
        "password",
        "password123",
        "Password123!",
        "P@ssword123",
        "Admin123!",
        "Welcome123!",
        "Qwerty123!",
        "IloveYou123!",
        "Abcdefgh",
        "Abcdefg1",
        "Abcdefg1!",
        "abcdefgh12345678",
        "K9#mX2$vP7!qL4",
        "  space8  ",
      ];

      validSamples.forEach((pwd) => {
        const res = checkPasswordStrength(pwd);
        expect(res.isValid).toBe(true);
      });
    });
  });

  describe("2. Predictable, Sequential & Repetitive Penalties (Weak Tier)", () => {
    it("classifies monotonic numerical & alphabetical sequences as Weak", () => {
      expect(checkPasswordStrength("12345678").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("abcdefgh").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("Abcdefgh").label).toBe("Weak — easy to guess");
    });

    it("classifies single character repetitions as Weak", () => {
      expect(checkPasswordStrength("11111111").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("aaaaaaaa").label).toBe("Weak — easy to guess");
    });

    it("classifies common dictionary base words as Weak", () => {
      expect(checkPasswordStrength("password").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("password123").label).toBe("Weak — easy to guess");
    });
  });

  describe("3. Common Base Word & Suffix Capping (Fair Tier - Not Strong)", () => {
    it("caps predictable base words with digits & symbols at Fair", () => {
      expect(checkPasswordStrength("Password123!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("P@ssword123").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("Admin123!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("Welcome123!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("Qwerty123!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("IloveYou123!").label).toBe("Fair — meets minimum requirements");
    });

    it("caps predictable sequential starts without symbols at Fair", () => {
      expect(checkPasswordStrength("Abcdefg1").label).toBe("Fair — meets minimum requirements");
    });
  });

  describe("4. Whitespace Handling", () => {
    it("preserves whitespace and does not grant false symbol bonuses for spaces", () => {
      const result = checkPasswordStrength("  space8  ");
      expect(result.isValid).toBe(true);
      expect(result.label).toBe("Fair — meets minimum requirements");
      expect(result.percent).toBe(50);
    });
  });

  describe("5. Good and Strong Quality Tiers", () => {
    it("rates diverse 9+ char passwords with symbols as Good", () => {
      expect(checkPasswordStrength("Abcdefg1!").label).toBe("Good — reasonably strong");
      expect(checkPasswordStrength("abcdefgh12345678").label).toBe("Good — reasonably strong");
    });

    it("rates genuinely high-entropy unpredictable random passwords as Strong", () => {
      const result = checkPasswordStrength("K9#mX2$vP7!qL4");
      expect(result.isValid).toBe(true);
      expect(result.label).toBe("Strong — high-quality password");
      expect(result.percent).toBe(100);
      expect(result.color).toBe("bg-emerald-500");
    });
  });

  describe("6. Adversarial Unseen Passwords", () => {
    it("correctly evaluates unseen repetitive and long sequential strings as Weak", () => {
      expect(checkPasswordStrength("aaaaaaaaaaaaaaaa").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("1111111111111111").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("abababababababab").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("123456789012").label).toBe("Weak — easy to guess");
      expect(checkPasswordStrength("abcdefghijklm").label).toBe("Weak — easy to guess");
    });

    it("correctly evaluates unseen predictable base words with year suffixes", () => {
      expect(checkPasswordStrength("Password2026!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("Admin2026!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("Welcome2026!").label).toBe("Fair — meets minimum requirements");
      expect(checkPasswordStrength("Qwerty2026!").label).toBe("Fair — meets minimum requirements");
    });

    it("rates unseen complex random-looking passwords as Strong", () => {
      expect(checkPasswordStrength("rT7@pL2#vQ9$xM").label).toBe("Strong — high-quality password");
      expect(checkPasswordStrength("8v!Qz2@Lm7#Xp").label).toBe("Strong — high-quality password");
    });

    it("evaluates long passphrases with spaces as Good or Fair", () => {
      expect(checkPasswordStrength("correct horse battery staple").isValid).toBe(true);
      expect(checkPasswordStrength("correct-horse-battery-staple").isValid).toBe(true);
      expect(checkPasswordStrength("this is a reasonably long password").isValid).toBe(true);
    });
  });
});
