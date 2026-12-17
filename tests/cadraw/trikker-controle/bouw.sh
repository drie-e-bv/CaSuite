#!/bin/sh
# Bouwt de lege Windows-onderdelen, het schema-hulpmiddel en trikval (zonder NuGet: nuget.config heeft geen bronnen).
set -e; cd "$(dirname "$0")"
for s in WindowsBase System.Drawing PresentationFramework System.Windows.Forms; do (cd stubs/$s && dotnet build -c Release -v q --configfile ../../nuget.config >/dev/null); done
(cd schema && dotnet build -c Release -v q --configfile ../nuget.config >/dev/null)
dotnet build trikval.csproj -c Release -v q --configfile nuget.config >/dev/null
echo klaar
