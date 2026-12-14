"""Navigation readiness waits without swallowing application exceptions."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'config-tools' / 'browser'))
from browser_check import Browser
from rail_usability_driver import Driver

class Probe:
    wait = Browser.wait
    def __init__(self, body, result=True):
        self.body = iter(body)
        self.result = result
        self.predicates = 0
    def evaluate(self, expression):
        if expression == 'document.body !== null':
            return next(self.body)
        self.predicates += 1
        if isinstance(self.result, Exception):
            raise self.result
        return self.result

class NavigationWait(unittest.TestCase):
    def test_body_must_exist_before_predicate_is_read(self):
        probe = Probe([False, True])
        probe.wait('document.body.innerText.includes("ready")')
        self.assertEqual(probe.predicates, 1)
    def test_real_type_error_remains_a_failure(self):
        probe = Probe([True], RuntimeError('TypeError: application regression'))
        with self.assertRaisesRegex(RuntimeError, 'application regression'):
            probe.wait('actual predicate')

class AtomicProbe:
    wait = Driver.wait
    def __init__(self, states):
        self.states = iter(states)
        self.expressions = []
    def evaluate(self, expression):
        self.expressions.append(expression)
        value = next(self.states)
        if isinstance(value, Exception):
            raise value
        return value

class RailwayNavigationWait(unittest.TestCase):
    def test_body_guard_and_predicate_share_one_browser_evaluation(self):
        probe = AtomicProbe([False, True])
        probe.wait('document.body.innerText.includes("ready")')
        self.assertEqual(probe.expressions, ['document.body !== null && (document.body.innerText.includes("ready"))'] * 2)
    def test_actual_predicate_failure_is_not_swallowed(self):
        probe = AtomicProbe([RuntimeError('TypeError: application regression')])
        with self.assertRaisesRegex(RuntimeError, 'application regression'):
            probe.wait('actual predicate')

if __name__ == '__main__':
    unittest.main()
