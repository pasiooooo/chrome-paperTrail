"""Abstract proof obligations, not a proof of the DOM, JS engine or every publisher.
Run: python scripts/verify-invariants.py (z3-solver). No network or user records.
"""
from z3 import And, Bool, If, Int, Not, Or, Solver, sat, unsat


def check(name, assumptions, property_, expected=unsat):
    solver = Solver()
    solver.set(timeout=5000)
    solver.add(*assumptions, Not(property_))
    actual = solver.check()
    if actual != expected:
        raise AssertionError((name, actual, solver.model() if actual == sat else None))
    print(name, 'proved' if actual == unsat else f'counterexample {solver.model()}')


# Roster model: each complete rendering repeats each ordered position r times.
# The first run is the representative. Any later run starts strictly after it.
i, j, width, run, block = map(Int, ['i', 'j', 'width', 'run', 'block'])
check('first occurrences preserve author order', [0 <= i, i < j, j < width, run > 0], i*run < j*run)
check('later copies cannot precede the first run', [0 <= i, i < width, run > 0, block >= 1],
      (block*width+i)*run > i*run)
check('legacy longest-list rule preserves size', [width == 2, block == 4],
      If(width*block > width, width*block, width) == width, sat)

# A profile merge checks a disjoint paper set and at most one non-empty ID per
# namespace. For any two source groups, a shared paper or different IDs veto it.
a, b = Int('leftID'), Int('rightID')
left, right = Bool('paperInLeft'), Bool('paperInRight')
join = And(Not(And(left, right)), Or(a == 0, b == 0, a == b))
check('one occurrence per paper after a permitted union', [join], If(left, 1, 0)+If(right, 1, 0) <= 1)
check('a populated identity survives union', [join, b != 0], If(a != 0, a, b) == b)
check('two different nonempty identities never join', [a != b, a != 0, b != 0], Not(join))

# ORCID: position p has weight 2^(15-p) before the check symbol, modulo 11.
# Use a symbolic pair of digits; the check digit itself is unique by construction.
for p in range(15):
    check(f'ORCID single-digit error at {p}', [0 <= a, a <= 9, 0 <= b, b <= 9, a != b],
          ((a-b)*(2**(15-p))) % 11 != 0)

# One timestamp at a time, with arbitrary nonnegative multiplicities, and one
# deletion threshold. These claims are about visit counts, not metadata order.
c, stamp, cutoff = Int('third'), Int('stamp'), Int('cutoff')
def maximum(x, y):
    return If(x >= y, x, y)

def retire(n):
    return If(stamp <= cutoff, 0, n)

counts = [a >= 0, b >= 0, c >= 0]
check('visit union is idempotent', counts, maximum(a, a) == a)
check('visit union commutes', counts, maximum(a, b) == maximum(b, a))
check('visit union associates', counts, maximum(maximum(a, b), c) == maximum(a, maximum(b, c)))
check('cutoff distributes over visit union', counts, retire(maximum(a,b)) == maximum(retire(a),retire(b)))
check('a deleted visit cannot return from a stale peer', counts + [stamp <= cutoff], retire(maximum(a,b)) == 0)
check('a timestamp uniquely identifies every distinct visit', [a == 1, b == 1], maximum(a,b) == a+b, sat)

# A document can only contribute a visit if the operation is not enrichment.
enrich, exists, seen, same_day = map(Bool, ['enrich', 'exists', 'seen', 'sameDay'])
counted = And(Not(enrich), Or(Not(exists), And(Not(seen), Not(same_day))))
check('enrichment cannot count or move lastSeenAt', [enrich], And(Not(counted), If(counted, stamp, cutoff) == cutoff))
check('same-day reload is neutral with a known marker', [exists, same_day], Not(counted))
