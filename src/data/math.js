// Math palette: Typst symbol names with the glyph they produce, and templates that wrap the selection.
const pairs = (s) => s.trim().split(/\s+/).map((p) => p.split('|'))

export const SYMBOL_GROUPS = [
  { name: 'Greek', symbols: pairs(`
    alpha|α beta|β gamma|γ delta|δ epsilon|ε zeta|ζ eta|η theta|θ iota|ι kappa|κ lambda|λ mu|μ nu|ν xi|ξ pi|π rho|ρ
    sigma|σ tau|τ upsilon|υ phi|φ chi|χ psi|ψ omega|ω Gamma|Γ Delta|Δ Theta|Θ Lambda|Λ Xi|Ξ Pi|Π Sigma|Σ Phi|Φ Psi|Ψ Omega|Ω`) },
  { name: 'Operators', symbols: pairs(`
    plus.minus|± minus.plus|∓ times|× div|÷ dot.op|⋅ ast|∗ compose|∘ plus.circle|⊕ times.circle|⊗
    sum|∑ product|∏ integral|∫ integral.double|∬ integral.cont|∮ partial|∂ nabla|∇ infinity|∞ dif|d`) },
  { name: 'Relations', symbols: pairs(`
    =|= !=|≠ <|< >|> <=|≤ >=|≥ approx|≈ equiv|≡ prop|∝ tilde.op|∼ lt.double|≪ gt.double|≫ prec|≺ succ|≻ perp|⊥ parallel|∥`) },
  { name: 'Arrows', symbols: pairs(`
    arrow.r|→ arrow.l|← arrow.l.r|↔ arrow.r.double|⇒ arrow.l.double|⇐ arrow.l.r.double|⇔ arrow.t|↑ arrow.b|↓
    arrow.r.bar|↦ arrow.r.long|⟶ arrow.r.squiggly|⇝ harpoon.rt|⇀`) },
  { name: 'Sets & logic', symbols: pairs(`
    in|∈ in.not|∉ subset|⊂ subset.eq|⊆ supset|⊃ supset.eq|⊇ union|∪ sect|∩ without|∖ emptyset|∅
    forall|∀ exists|∃ exists.not|∄ not|¬ and|∧ or|∨ NN|ℕ ZZ|ℤ QQ|ℚ RR|ℝ CC|ℂ`) },
]

const t = (title, label, before, after, placeholder) => ({ title, label, before, after, placeholder })

export const MATH_TEMPLATES = [
  t('Fraction', 'a⁄b', 'frac(', ', b)', 'a'),
  t('Square root', '√x', 'sqrt(', ')', 'x'),
  t('n-th root', 'ⁿ√x', 'root(n, ', ')', 'x'),
  t('Power', 'xⁿ', '', '^(n)', 'x'),
  t('Index', 'xᵢ', '', '_(i)', 'x'),
  t('Sum', '∑', 'sum_(i=1)^n ', '', 'a_i'),
  t('Product', '∏', 'product_(i=1)^n ', '', 'a_i'),
  t('Integral', '∫', 'integral_a^b ', ' dif x', 'f(x)'),
  t('Limit', 'lim', 'lim_(x -> 0) ', '', 'f(x)'),
  t('Matrix', '[⋯]', 'mat(', ', 2; 3, 4)', '1'),
  t('Vector', '(⋮)', 'vec(', ', y, z)', 'x'),
  t('Cases', '{', 'cases(', ' & "if" x > 0, -x & "otherwise")', 'x'),
  t('Binomial', '(ⁿₖ)', 'binom(', ', k)', 'n'),
  t('Absolute value', '|x|', 'abs(', ')', 'x'),
  t('Norm', '‖x‖', 'norm(', ')', 'x'),
  t('Hat accent', 'x̂', 'hat(', ')', 'x'),
  t('Bar accent', 'x̄', 'overline(', ')', 'x'),
  t('Arrow accent', 'x⃗', 'arrow(', ')', 'x'),
  t('Dot accent', 'ẋ', 'dot(', ')', 'x'),
  t('Text in math', '"ab"', '"', '"', 'text'),
  t('Aligned lines', 'a &= b', '\n  ', ' &= b \\\n    &= c\n', 'a'),
]
