#!/usr/bin/env python

"""
Edited from ccf-deadlines repository.

To use it normally as git pre-commit hook,
make a symlink and install dependencies:
$ ln -s ../../scripts/validate .git/hooks/pre-commit
$ pip install PyYAML jsonschema
"""

import os
import sys

from io import StringIO
from pprint import pprint
from unittest import TestCase, TestLoader, TextTestRunner

import jsonschema
import jsonschema.exceptions

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
MF_SCHEMA = None
MW_SCHEMA = None
MWR_SCHEMA = None
MWR_OTHER_SCHEMA = None
ASSETS_SCHEMA = None
SOFTENDO_SCHEMA = None

class NoDatesSafeLoader(yaml.SafeLoader):
    @classmethod
    def remove_implicit_resolver(cls, tag_to_remove):
        """
        Remove implicit resolvers for a particular tag

        Takes care not to modify resolvers in super classes.

        We want to load datetimes as strings, not dates, because we
        go on to serialise as json which doesn't have the advanced types
        of yaml, and leads to incompatibilities down the track.
        """
        if not 'yaml_implicit_resolvers' in cls.__dict__:
            cls.yaml_implicit_resolvers = cls.yaml_implicit_resolvers.copy()

        for first_letter, mappings in cls.yaml_implicit_resolvers.items():
            cls.yaml_implicit_resolvers[first_letter] = [(tag, regexp)
                                                         for tag, regexp in mappings
                                                         if tag != tag_to_remove]

NoDatesSafeLoader.remove_implicit_resolver('tag:yaml.org,2002:timestamp')

def load_mf_schema():
    global MF_SCHEMA
    with open(os.path.join(ROOT, 'scripts', 'mf-list-schema.yaml'), 'r', encoding="utf-8") as schema:
        MF_SCHEMA = yaml.load(schema, Loader=yaml.SafeLoader)

def load_mw_schema():
    global MW_SCHEMA
    with open(os.path.join(ROOT, 'scripts', 'mw-list-schema.yaml'), 'r', encoding="utf-8") as schema:
        MW_SCHEMA = yaml.load(schema, Loader=yaml.SafeLoader)

def load_mwr_schema():
    global MWR_SCHEMA
    with open(os.path.join(ROOT, 'scripts', 'mwr-list-schema.yaml'), 'r', encoding="utf-8") as schema:
        MWR_SCHEMA = yaml.load(schema, Loader=yaml.SafeLoader)

def load_mwr_other_schema():
    global MWR_OTHER_SCHEMA
    with open(os.path.join(ROOT, 'scripts', 'mwr-other-list-schema.yaml'), 'r', encoding="utf-8") as schema:
        MWR_OTHER_SCHEMA = yaml.load(schema, Loader=yaml.SafeLoader)

def load_assets_schema():
    global ASSETS_SCHEMA
    with open(os.path.join(ROOT, 'scripts', 'assets-list-schema.yaml'), 'r', encoding="utf-8") as schema:
        ASSETS_SCHEMA = yaml.load(schema, Loader=yaml.SafeLoader)

def load_softendo_schema():
    global SOFTENDO_SCHEMA
    with open(os.path.join(ROOT, 'scripts', 'softendo-list-schema.yaml'), 'r', encoding="utf-8") as schema:
        SOFTENDO_SCHEMA = yaml.load(schema, Loader=yaml.SafeLoader)

class MFListTest(TestCase):
    def test_mf_list_yaml_schema(self):
        load_mf_schema()
        self.assertTrue(os.path.isdir(ROOT))
        try:
            mf_list_path = os.path.join(ROOT, 'public', 'data', 'list-mf.yaml')
            mf_list_file = open(mf_list_path, 'r', encoding="utf-8")
        except Exception:
            self.fail(msg='Cannot open the list-mf.yaml file.')
        try:
            mf_list_yml = yaml.load(mf_list_file.read(), Loader=NoDatesSafeLoader)
        except Exception:
            self.fail(msg='list-mf.yaml file is invalid.')
        try:
            validator = jsonschema.Draft201909Validator(MF_SCHEMA, format_checker=jsonschema.FormatChecker())
            validator.validate(mf_list_yml)
        except jsonschema.exceptions.ValidationError:
            self.fail(msg=f'list-mf.yaml contains invalid properties')
        mf_list_file.close()

class MWListTest(TestCase):
    def test_mw_list_yaml_schema(self):
        load_mw_schema()
        self.assertTrue(os.path.isdir(ROOT))
        try:
            mw_list_path = os.path.join(ROOT, 'public', 'data', 'list-mw.yaml')
            mw_list_file = open(mw_list_path, 'r', encoding="utf-8")
        except Exception:
            self.fail(msg='Cannot open the list-mf.yaml file.')
        try:
            mw_list_yml = yaml.load(mw_list_file.read(), Loader=NoDatesSafeLoader)
        except Exception:
            self.fail(msg='list-mf.yaml file is invalid.')
        try:
            validator = jsonschema.Draft201909Validator(MW_SCHEMA, format_checker=jsonschema.FormatChecker())
            validator.validate(mw_list_yml)
        except jsonschema.exceptions.ValidationError:
            self.fail(msg=f'list-mf.yaml contains invalid properties')
        mw_list_file.close()

class MWRListTest(TestCase):
    def test_mwr_list_yaml_schema(self):
        load_mwr_schema()
        self.assertTrue(os.path.isdir(ROOT))
        try:
            mwr_list_path = os.path.join(ROOT, 'public', 'data', 'list-mwr-db.yaml')
            mwr_list_file = open(mwr_list_path, 'r', encoding="utf-8")
        except Exception:
            self.fail(msg='Cannot open the list-mwr-db.yaml file.')
        try:
            mwr_list_yml = yaml.load(mwr_list_file.read(), Loader=NoDatesSafeLoader)
        except Exception:
            self.fail(msg='list-mwr-db.yaml file is invalid.')
        try:
            validator = jsonschema.Draft201909Validator(MWR_SCHEMA, format_checker=jsonschema.FormatChecker())
            validator.validate(mwr_list_yml)
        except jsonschema.exceptions.ValidationError:
            self.fail(msg='list-mwr-db.yaml contains invalid properties')
        mwr_list_file.close()


class MWROtherListTest(TestCase):
    def test_mwr_other_list_yaml_schema(self):
        load_mwr_other_schema()
        self.assertTrue(os.path.isdir(ROOT))
        try:
            path = os.path.join(ROOT, 'public', 'data', 'list-mwr-other.yaml')
            f = open(path, 'r', encoding="utf-8")
        except Exception:
            self.fail(msg='Cannot open the list-mwr-other.yaml file.')
        try:
            data = yaml.load(f.read(), Loader=NoDatesSafeLoader)
        except Exception:
            self.fail(msg='list-mwr-other.yaml file is invalid.')
        try:
            validator = jsonschema.Draft201909Validator(MWR_OTHER_SCHEMA, format_checker=jsonschema.FormatChecker())
            validator.validate(data or [])
        except jsonschema.exceptions.ValidationError:
            self.fail(msg='list-mwr-other.yaml contains invalid properties')
        f.close()

class AssetsListTest(TestCase):
    def test_assets_list_yaml_schema(self):
        load_assets_schema()
        self.assertTrue(os.path.isdir(ROOT))
        try:
            assets_list_path = os.path.join(ROOT, 'public', 'data', 'list-assets.yaml')
            assets_list_file = open(assets_list_path, 'r', encoding="utf-8")
        except Exception:
            self.fail(msg='Cannot open the list-assets.yaml file.')
        try:
            assets_list_yml = yaml.load(assets_list_file.read(), Loader=NoDatesSafeLoader)
        except Exception:
            self.fail(msg='list-assets.yaml file is invalid.')
        try:
            validator = jsonschema.Draft201909Validator(ASSETS_SCHEMA, format_checker=jsonschema.FormatChecker())
            validator.validate(assets_list_yml)
        except jsonschema.exceptions.ValidationError:
            self.fail(msg='list-assets.yaml contains invalid properties')
        assets_list_file.close()

class SoftendoListTest(TestCase):
    def test_softendo_list_yaml_schema(self):
        load_softendo_schema()
        self.assertTrue(os.path.isdir(ROOT))
        try:
            softendo_list_path = os.path.join(ROOT, 'public', 'data', 'list-softendo.yaml')
            softendo_list_file = open(softendo_list_path, 'r', encoding="utf-8")
        except Exception:
            self.fail(msg='Cannot open the list-softendo.yaml file.')
        try:
            softendo_list_yml = yaml.load(softendo_list_file.read(), Loader=NoDatesSafeLoader)
        except Exception:
            self.fail(msg='list-softendo.yaml file is invalid.')
        try:
            validator = jsonschema.Draft201909Validator(SOFTENDO_SCHEMA, format_checker=jsonschema.FormatChecker())
            validator.validate(softendo_list_yml)
        except jsonschema.exceptions.ValidationError:
            self.fail(msg='list-softendo.yaml contains invalid properties')
        softendo_list_file.close()

def run_test(testcases, msg):
    failures = 0
    for testcase in testcases:
        output = StringIO()
        suite = TestLoader().loadTestsFromTestCase(testcase)
        runner = TextTestRunner(output, verbosity=0)
        results = runner.run(suite)
        if not results.wasSuccessful():
            print(output.getvalue())
            failures += len(results.failures)
    if failures > 0:
        sys.exit(1)


def usage():
    print(__doc__)


if __name__ == '__main__':

    if '-h' in sys.argv or '--help' in sys.argv:
        usage()
        sys.exit(0)

    run_test([MFListTest, MWListTest, MWRListTest, MWROtherListTest, AssetsListTest, SoftendoListTest],
             msg=('\033[1;31mThere are {0} error(s) inside repo. Please fix the errors and commit again.\033[m'))
