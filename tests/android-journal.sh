#!/usr/bin/env bash
# JVM test with a temporary storage directory and simulated Android APIs.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
curl -fsSL https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar -o json.jar
echo '3cf6cd6892e32e2b4c1c39e0f52f5248a2f5b37646fdfbb79a66b46b618414ed  json.jar' | sha256sum -c -
cat > Context.java <<'JAVA'
package android.content;
import java.io.File;
public class Context {
 public File getFilesDir(){return new File("testdata");}
 public Context getSharedPreferences(String k,int i){return this;}
 public Context edit(){return this;}
 public Context putInt(String k,int i){return this;}
 public Context putLong(String k,long i){return this;}
 public void apply(){}
}
JAVA
echo 'package android.net; public class Network {}' >Network.java
cat > Check.java <<'JAVA'
package de.schrittstadt;
import android.content.Context;
import android.net.Network;
import java.io.*;
import java.nio.file.*;
class Sender {
 int status=202;
 int sent;
 int archive(Network n,String data)throws IOException {
  sent++;
  if (status==0) throw new IOException("offline");
  return status;
 }
}
class Check {
 public static void main(String[] args) throws Exception {
  Context c=new Context();
  Network wifi=new Network();
  Sender sender=new Sender();
  Journal j=new Journal(c,"abc",70);
  j.append(1000,3,0,false);
  j.finish(1000,3,0);
  File valid=Journal.pending(c)[0];
  File bad=new File(valid.getParentFile(),"0-broken.walk");
  Files.writeString(bad.toPath(),"bad header\n");
  sender.status=0;
  try { Journal.upload(c,sender,wifi); throw new AssertionError(); } catch(IOException expected) {}
  assert valid.exists() && bad.exists();
  sender.status=202;
  assert !Journal.upload(c,sender,wifi);
  assert sender.sent==2 && valid.exists();
  sender.status=204;
  try { Journal.upload(c,sender,wifi); throw new AssertionError(); } catch(Journal.Damaged expected) {}
  assert sender.sent==3 && !valid.exists() && bad.exists();
  System.out.println("Journal: offline, damaged first file, 202 retry and 204 commit OK");
 }
}
JAVA
javac -cp json.jar -d . Context.java Network.java Check.java "$root"/wear/src/de/schrittstadt/Journal.java
java -ea -cp .:json.jar de.schrittstadt.Check
