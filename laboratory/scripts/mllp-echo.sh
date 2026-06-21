#!/bin/sh
# Reads one MLLP-framed message and responds with an MLLP ACK.
# Used by the mllp-echo Docker service to mock the LIS MLLP endpoint.
VT=$(printf '\013')
FS=$(printf '\034')
CR=$(printf '\015')
dd bs=4096 count=1 > /dev/null 2>&1
printf '%sMSH|^~\\&|LIS_SYSTEM|LAB|INTEGRATION_ENGINE|INTU|||ACK^O01|ACK001|P|2.5.1\rMSA|AA|MSG00001%s%s' "$VT" "$FS" "$CR"
