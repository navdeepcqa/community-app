source "https://rubygems.org"
gem 'compass', '~> 1'
gem 'sass-css-importer', '~> 1.0.0.beta.0'
gem 'scss_lint', '~> 0'
# ffi >= 1.17 needs Ruby 3; the Compass build image runs Ruby 2.7 (gems.rb is otherwise unpinned).
gem 'ffi', '< 1.17'
